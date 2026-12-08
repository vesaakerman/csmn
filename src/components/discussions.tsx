"use client";
import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  Plus,
  MessageSquare,
  Heart,
  CornerDownRight,
  Flag,
  Trash2,
  Send,
  MessagesSquare,
} from "lucide-react";
import { useCommunity } from "@/lib/community-store";
import { fullName, dayLabel } from "@/lib/utils";
import {
  Avatar,
  PageTitle,
  SearchBox,
  Modal,
  Field,
  Empty,
  Confirm,
} from "./ui";
export function ReportModal({
  type,
  id,
  onClose,
}: {
  type: string;
  id: string;
  onClose: () => void;
}) {
  const { act, busy } = useCommunity();
  const [reason, setReason] = useState("");
  return (
    <Modal title="Report to the CSMN team" onClose={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (
            await act(
              "report",
              { type, id, reason: reason.trim() },
              "Report recorded for review",
            )
          )
            onClose();
        }}
      >
        <p>
          Tell us what happened. Reports are visible only to you and the
          organisers.
        </p>
        <Field label="Reason">
          <textarea
            autoFocus
            required
            minLength={5}
            maxLength={2000}
            rows={5}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </Field>
        <div className="form-actions">
          <button type="button" className="button" onClick={onClose}>
            Cancel
          </button>
          <button
            disabled={busy || reason.trim().length < 5}
            className="button primary"
          >
            Submit report
          </button>
        </div>
      </form>
    </Modal>
  );
}
export function DiscussionsView() {
  const { state, act, busy } = useCommunity(),
    params = useSearchParams();
  const [selected, setSelected] = useState(params.get("topic") || ""),
    [query, setQuery] = useState(""),
    [create, setCreate] = useState(false),
    [title, setTitle] = useState(""),
    [body, setBody] = useState(""),
    [confirm, setConfirm] = useState(false),
    [reply, setReply] = useState(""),
    [replyTo, setReplyTo] = useState<string | null>(null),
    [report, setReport] = useState<{ type: string; id: string } | null>(null),
    [deleting, setDeleting] = useState<{
      type: "deleteDiscussion" | "deleteReply";
      id: string;
    } | null>(null);
  const topics =
    state?.discussions.filter(
      (x) =>
        !state.blocks.includes(x.author_id) &&
        `${x.title} ${x.body}`.toLowerCase().includes(query.toLowerCase()),
    ) || [];
  const topic = topics.find((x) => x.id === selected) || topics[0];
  const replies =
    state?.replies.filter(
      (x) =>
        x.discussion_id === topic?.id && !state.blocks.includes(x.author_id),
    ) || [];
  useEffect(() => {
    setReply("");
    setReplyTo(null);
  }, [topic?.id]);
  if (!state) return null;
  const member = (id: string) => state.members.find((m) => m.id === id);
  const liked = state.reactions.some(
    (x) => x.discussion_id === topic?.id && x.user_id === state.profile.id,
  );
  const reactionCount = state.reactions.filter(
    (x) => x.discussion_id === topic?.id,
  ).length;
  return (
    <>
      <PageTitle
        eyebrow="QUESTIONS WELCOME. STORIES WELCOME."
        title="Let’s talk about it."
        description="A place for thoughtful questions, shared experiences, and growing together."
        actions={
          <button className="button primary" onClick={() => setCreate(true)}>
            <Plus size={18} />
            New discussion
          </button>
        }
      />
      <div className="card split-layout discussion-layout">
        <aside className="split-sidebar">
          <SearchBox
            value={query}
            onChange={setQuery}
            placeholder="Find a conversation"
          />
          <div className="sidebar-label">
            COMMUNITY CONVERSATIONS <span>{topics.length}</span>
          </div>
          {topics.map((t) => (
            <button
              key={t.id}
              className={`topic-preview ${topic?.id === t.id ? "selected" : ""}`}
              onClick={() => setSelected(t.id)}
            >
              <span className="topic-preview-icon">
                <MessagesSquare size={18} />
              </span>
              <strong>{t.title}</strong>
              <small>
                {fullName(member(t.author_id))} · {dayLabel(t.created_at)}
              </small>
              <span className="topic-replies">
                <MessageSquare size={13} />
                {
                  state.replies.filter((x) => x.discussion_id === t.id).length
                }{" "}
                replies
              </span>
            </button>
          ))}
          {!topics.length && (
            <p className="small-empty">No conversations found.</p>
          )}
        </aside>
        <section className="discussion-main">
          {topic ? (
            <>
              <div className="thread-heading">
                <span className="eyebrow">A COMMUNITY CONVERSATION</span>
                <h2>{topic.title}</h2>
                <p>
                  Started by {fullName(member(topic.author_id))} ·{" "}
                  {dayLabel(topic.created_at)}
                </p>
              </div>
              <div className="thread-post original-post">
                <Avatar member={member(topic.author_id)} />
                <div className="post-content">
                  <div className="post-heading">
                    <strong>{fullName(member(topic.author_id))}</strong>
                    <time>{dayLabel(topic.created_at)}</time>
                  </div>
                  <p>{topic.body}</p>
                  <div className="post-actions">
                    <button
                      className={liked ? "liked" : ""}
                      disabled={busy}
                      onClick={() => void act("reaction", { id: topic.id })}
                    >
                      <Heart size={15} fill={liked ? "currentColor" : "none"} />
                      {reactionCount || "Like"}
                    </button>
                    <button
                      onClick={() =>
                        document.getElementById("reply-input")?.focus()
                      }
                    >
                      <MessageSquare size={15} />
                      Reply
                    </button>
                    {topic.author_id === state.profile.id ? (
                      <button
                        onClick={() =>
                          setDeleting({
                            type: "deleteDiscussion",
                            id: topic.id,
                          })
                        }
                      >
                        <Trash2 size={14} />
                        Delete
                      </button>
                    ) : (
                      <button
                        aria-label="Report discussion"
                        onClick={() =>
                          setReport({ type: "discussion", id: topic.id })
                        }
                      >
                        <Flag size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <div className="reply-count">
                {replies.length} {replies.length === 1 ? "REPLY" : "REPLIES"}
              </div>
              {replies.map((r) => {
                const liked = state.replyReactions.some(
                  (x) => x.reply_id === r.id && x.user_id === state.profile.id,
                );
                const parent = state.replies.find((x) => x.id === r.parent_id);
                return (
                  <div
                    className={`thread-post ${parent ? "nested-post" : ""}`}
                    key={r.id}
                  >
                    <Avatar member={member(r.author_id)} size="small" />
                    <div className="post-content">
                      <div className="post-heading">
                        <strong>{fullName(member(r.author_id))}</strong>
                        <time>{dayLabel(r.created_at)}</time>
                      </div>
                      {parent && (
                        <div className="reply-context">
                          <CornerDownRight size={13} />
                          Replying to {fullName(member(parent.author_id))}
                        </div>
                      )}
                      <p>{r.body}</p>
                      <div className="post-actions">
                        <button
                          disabled={busy}
                          className={liked ? "liked" : ""}
                          onClick={() =>
                            void act("replyReaction", { id: r.id })
                          }
                        >
                          <Heart
                            size={15}
                            fill={liked ? "currentColor" : "none"}
                          />
                          {state.replyReactions.filter(
                            (x) => x.reply_id === r.id,
                          ).length || "Like"}
                        </button>
                        <button
                          onClick={() => {
                            setReplyTo(r.id);
                            setReply(`@${fullName(member(r.author_id))} `);
                            document.getElementById("reply-input")?.focus();
                          }}
                        >
                          <MessageSquare size={15} />
                          Reply
                        </button>
                        {r.author_id === state.profile.id ? (
                          <button
                            onClick={() =>
                              setDeleting({ type: "deleteReply", id: r.id })
                            }
                          >
                            <Trash2 size={14} />
                            Delete
                          </button>
                        ) : (
                          <button
                            aria-label="Report reply"
                            onClick={() =>
                              setReport({ type: "reply", id: r.id })
                            }
                          >
                            <Flag size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              <form
                className="reply-form"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (
                    await act(
                      "reply",
                      {
                        discussionId: topic.id,
                        body: reply.trim(),
                        parentId: replyTo,
                      },
                      "Reply posted",
                    )
                  ) {
                    setReply("");
                    setReplyTo(null);
                  }
                }}
              >
                <Avatar member={state.profile} size="small" />
                <div>
                  {replyTo && (
                    <div className="replying-label">
                      Replying to{" "}
                      {fullName(
                        member(
                          state.replies.find((r) => r.id === replyTo)
                            ?.author_id || "",
                        ),
                      )}
                      <button type="button" onClick={() => setReplyTo(null)}>
                        Cancel
                      </button>
                    </div>
                  )}
                  <textarea
                    id="reply-input"
                    aria-label="Your reply"
                    required
                    maxLength={10000}
                    rows={3}
                    value={reply}
                    placeholder="Add your thoughts. A little kindness goes a long way."
                    onChange={(e) => setReply(e.target.value)}
                  />
                  <div className="reply-form-bottom">
                    <small>Keep it kind. Stay curious.</small>
                    <button
                      disabled={busy || !reply.trim()}
                      className="button primary"
                    >
                      <Send size={15} />
                      Post reply
                    </button>
                  </div>
                </div>
              </form>
            </>
          ) : (
            <Empty title="Start a good conversation">
              <p>
                Share a question, something you’ve learned, or a thought for the
                community.
              </p>
              <button
                className="button primary"
                onClick={() => setCreate(true)}
              >
                New discussion
              </button>
            </Empty>
          )}
        </section>
      </div>
      {create && (
        <Modal
          title="Start a conversation"
          onClose={() => {
            setCreate(false);
            setConfirm(false);
          }}
        >
          {confirm ? (
            <>
              <span className="eyebrow">READY TO SHARE?</span>
              <h3>{title}</h3>
              <p className="preview-body">{body}</p>
              <div className="form-actions">
                <button className="button" onClick={() => setConfirm(false)}>
                  Keep editing
                </button>
                <button
                  disabled={busy}
                  className="button primary"
                  onClick={async () => {
                    if (
                      await act(
                        "discussion",
                        { title: title.trim(), body: body.trim() },
                        "Discussion posted",
                      )
                    ) {
                      setCreate(false);
                      setConfirm(false);
                      setTitle("");
                      setBody("");
                      setSelected("");
                    }
                  }}
                >
                  Confirm & post
                </button>
              </div>
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setConfirm(true);
              }}
            >
              <Field label="What’s on your mind?">
                <input
                  autoFocus
                  required
                  minLength={5}
                  maxLength={160}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Give your conversation a title"
                />
              </Field>
              <Field label="Your thoughts">
                <textarea
                  required
                  maxLength={10000}
                  rows={6}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="A question, a story, a moment of encouragement…"
                />
              </Field>
              <p className="muted small">
                Discussions are visible to signed-in community members.
              </p>
              <div className="form-actions">
                <button
                  type="button"
                  className="button"
                  onClick={() => setCreate(false)}
                >
                  Cancel
                </button>
                <button
                  disabled={title.trim().length < 5 || !body.trim()}
                  className="button primary"
                >
                  Review & post
                </button>
              </div>
            </form>
          )}
        </Modal>
      )}
      {report && <ReportModal {...report} onClose={() => setReport(null)} />}
      {deleting && (
        <Confirm
          title="Delete this post?"
          body="This cannot be undone. Replies underneath it will also be removed."
          busy={busy}
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            if (await act(deleting.type, { id: deleting.id }, "Post deleted"))
              setDeleting(null);
          }}
        />
      )}
    </>
  );
}
