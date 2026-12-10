import assert from 'node:assert/strict';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import nextEnv from '@next/env';
import {createClient} from '@sanity/client';

async function main() {
  const args=process.argv.slice(2);
  assert(args.every(arg=>['--dry-run','--apply'].includes(arg)), 'Use --dry-run or --apply.');
  const apply=args.includes('--apply');
  nextEnv.loadEnvConfig(process.cwd(),true);
  const plan=JSON.parse(await readFile(resolve('scripts/data/song-lyrics-sources-2026-12-10.json'),'utf8'));
  assert.equal(plan.projectId,'pzf4qhex');
  assert.equal(plan.dataset,'production');
  assert.equal(plan.projectId,process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,'Sanity project mismatch.');
  assert.equal(plan.dataset,process.env.NEXT_PUBLIC_SANITY_DATASET,'Sanity dataset mismatch.');
  assert(process.env.SANITY_API_WRITE_TOKEN,'Configure SANITY_API_WRITE_TOKEN in .env.local.');
  assert.equal(plan.songs.length,103,'Unexpected catalogue size.');
  const ids=plan.songs.map(row=>row.id);
  assert.equal(new Set(ids).size,ids.length,'Duplicate document IDs.');
  const approved=plan.songs.filter(row=>row.publish===true);
  for(const row of approved){
    assert(/^video\.(chinese|english)-worship\.[\w-]+$/.test(row.id),'Unexpected song ID.');
    assert(['download','lyrics-page'].includes(row.status),'Unverified source in import.');
    const url=new URL(row.sanityUrl || row.sourceUrl);
    assert(url.protocol==='https:' && !url.username && !url.password,'Invalid source URL.');
  }
  const client=createClient({projectId:plan.projectId,dataset:plan.dataset,apiVersion:'2026-01-01',useCdn:false,perspective:'raw',token:process.env.SANITY_API_WRITE_TOKEN});
  const docs=await client.fetch('*[_id in $ids || _id in $drafts]',{ids,drafts:ids.map(id=>'drafts.'+id)});
  assert(!docs.some(doc=>doc._id.startsWith('drafts.')),'A song has an unpublished draft. Review before importing.');
  assert.equal(docs.length,ids.length,'Some songs no longer exist.');
  const before=new Map(docs.map(doc=>[doc._id,doc]));
  const patches=[];
  let preserved=0;
  for(const row of approved){
    const doc=before.get(row.id);
    assert(doc._type==='video' && ['chinese-worship','english-worship'].includes(doc.collection),'Unexpected document type.');
    assert.equal(doc.language,row.language,'Song language changed since research.');
    const url=row.sanityUrl || row.sourceUrl;
    if(doc.lyricsUrl===url)continue;
    if(doc.lyricsUrl){preserved++;continue;}
    patches.push({patch:{id:doc._id,ifRevisionID:doc._rev,set:{lyricsUrl:url}}});
  }
  const backup=resolve('backups/sanity','song-lyrics-links-'+new Date().toISOString().replace(/[:.]/g,'-'));
  await mkdir(backup,{recursive:true,mode:0o700});
  for(const [name,value] of [['before',docs],['patches',patches],['plan',plan]]) await writeFile(resolve(backup,name+'.json'),JSON.stringify(value,null,2),{mode:0o600});
  console.log(JSON.stringify({mode:apply?'apply':'dry-run',catalogue:docs.length,approved:approved.length,patches:patches.length,preserved,backup}));
  if(!patches.length)return;
  await client.mutate(patches,{dryRun:true,returnDocuments:false});
  console.log('Sanity accepted the complete transaction in dry-run mode.');
  if(!apply)return;
  const result=await client.mutate(patches,{visibility:'sync',returnDocuments:false});
  const after=await client.fetch('*[_id in $ids]',{ids});
  await writeFile(resolve(backup,'after.json'),JSON.stringify(after,null,2),{mode:0o600});
  await writeFile(resolve(backup,'result.json'),JSON.stringify(result,null,2),{mode:0o600});
  assert.equal(after.length,docs.length);
  const changes=new Map(patches.map(p=>[p.patch.id,p.patch.set.lyricsUrl]));
  for(const doc of after){
    const old=before.get(doc._id);
    if(changes.has(doc._id))assert.equal(doc.lyricsUrl,changes.get(doc._id),'Link was not saved.');
    for(const key of new Set([...Object.keys(old),...Object.keys(doc)])){
      if(['_rev','_updatedAt'].includes(key) || (key==='lyricsUrl' && changes.has(doc._id)))continue;
      assert.deepEqual(doc[key],old[key],doc._id+': unrelated field changed: '+key);
    }
  }
  console.log(JSON.stringify({updated:patches.length,verified:after.length,unrelatedFields:'unchanged'}));
}
main().catch(error=>{console.error('Lyric-link import failed:',error instanceof Error?error.message:'Unknown error');process.exitCode=1;});
