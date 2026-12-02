"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AccountStatusBadge } from "@/components/account/account-primitives";
import type { AccountTicket } from "@/components/account/types";
import { SelectMenu } from "@/components/desk/ui/primitives";
import { formatDateTime, formatShortDate } from "@/lib/format";

const QUICK_TOPICS = [
  {
    id: "delivery",
    title: "Order or courier status",
    subtitle: "Tracking, dispatch timing, or address change",
    subject: "Order & delivery check",
  },
  {
    id: "sizing",
    title: "Wrong size or fit help",
    subtitle: "Size exchange request or measurement check",
    subject: "Size & fit assistance",
  },
  {
    id: "billing",
    title: "Payment or store credit",
    subtitle: "Stitch payment reconciliation or credit balance",
    subject: "Payment or store credit inquiry",
  },
  {
    id: "community",
    title: "Community or product note",
    subtitle: "Feedback, Ekklesia note, or future piece request",
    subject: "Note for One Body Temple",
  },
] as const;

export function SupportRoom({
  tickets,
  email,
  orderOptions,
  initialOrderId = "",
  initialTopic = "",
  onCreateTicket,
  onReplyTicket,
}: {
  tickets: AccountTicket[];
  email: string;
  orderOptions: { value: string; label: string }[];
  initialOrderId?: string;
  initialTopic?: string;
  onCreateTicket?: (formData: FormData) => Promise<void>;
  onReplyTicket?: (ticketId: string, formData: FormData) => Promise<void>;
}) {
  const startInCompose =
    tickets.length === 0 || Boolean(initialOrderId) || Boolean(initialTopic);
  const [selectedId, setSelectedId] = useState<string | "new">(
    startInCompose ? "new" : (tickets[0]?._id ?? "new"),
  );
  const [subject, setSubject] = useState(initialTopic);
  const [selectedOrderId, setSelectedOrderId] = useState(initialOrderId);
  const [body, setBody] = useState("");
  const [replyText, setReplyText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sentNotice, setSentNotice] = useState("");

  useEffect(() => {
    if (initialOrderId || initialTopic) {
      setSelectedId("new");
      if (initialOrderId) setSelectedOrderId(initialOrderId);
      if (initialTopic) setSubject(initialTopic);
    }
  }, [initialOrderId, initialTopic]);

  const activeTicket =
    selectedId === "new"
      ? null
      : (tickets.find((t) => t._id === selectedId) ?? tickets[0] ?? null);

  const pickQuickTopic = (topicSubject: string) => {
    setSelectedId("new");
    setSubject(topicSubject);
    setSentNotice("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl tracking-tight text-ink sm:text-4xl">
            Direct Support
          </h1>
          <p className="mt-1 text-sm text-ink/65">
            Direct line to the One Body Temple desk. Every reply appears here and goes to your
            email.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setSelectedId("new");
            setSentNotice("");
          }}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink px-4 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition hover:bg-black active:translate-y-px"
        >
          <span>+ New conversation</span>
        </button>
      </div>

      {/* 4 QUICK ISSUE TRIAGE BUTTONS */}
      <section
        aria-label="Quick support topics"
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4"
      >
        {QUICK_TOPICS.map((item) => {
          const active = selectedId === "new" && subject === item.subject;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => pickQuickTopic(item.subject)}
              className={`rounded-2xl border p-3.5 text-left transition active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
                active
                  ? "border-ink bg-ink text-white shadow-sm"
                  : "border-black/[0.09] bg-white text-ink shadow-[0_1px_2px_rgba(14,14,14,0.03)] hover:border-black/25"
              }`}
            >
              <p className="text-xs font-semibold">{item.title}</p>
              <p className={`mt-0.5 text-[11px] ${active ? "text-white/70" : "text-ink/60"}`}>
                {item.subtitle}
              </p>
            </button>
          );
        })}
      </section>

      {/* 12-COL SPLIT MASTER-DETAIL CONCIERGE */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* LEFT 5 COLS: CONVERSATION LIST */}
        <section className="overflow-hidden rounded-2xl border border-black/[0.09] bg-white shadow-[0_1px_2px_rgba(14,14,14,0.04)] lg:col-span-5">
          <div className="flex items-center justify-between border-b border-black/[0.08] px-4 py-3.5">
            <span className="text-xs font-semibold text-ink">
              Your conversations ({tickets.length})
            </span>
            <button
              type="button"
              onClick={() => setSelectedId("new")}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                selectedId === "new"
                  ? "bg-ink text-white"
                  : "bg-bone text-ink hover:bg-bone/80"
              }`}
            >
              New message
            </button>
          </div>

          {tickets.length === 0 ? (
            <div className="p-5">
              <div className="rounded-xl bg-[#F8F7F4] p-4">
                <p className="text-xs font-semibold text-ink">No open issues</p>
                <p className="mt-1 text-xs leading-5 text-ink/65">
                  Use the composer to ask about sizing, an order, or anything else. Your full
                  conversation history stays saved here.
                </p>
              </div>
            </div>
          ) : (
            <ul className="max-h-[520px] divide-y divide-black/[0.07] overflow-y-auto">
              {tickets.map((ticket) => {
                const selected = activeTicket?._id === ticket._id && selectedId !== "new";
                const lastMsg = ticket.messages[ticket.messages.length - 1];
                return (
                  <li key={ticket._id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(ticket._id);
                        setSentNotice("");
                      }}
                      className={`w-full p-4 text-left transition ${
                        selected ? "bg-bone/65" : "hover:bg-[#F8F7F4]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="line-clamp-1 text-xs font-semibold text-ink">
                          {ticket.subject}
                        </p>
                        <AccountStatusBadge status={ticket.status} />
                      </div>
                      {ticket.orderReference ? (
                        <span className="mt-1 inline-block rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink ring-1 ring-black/10">
                          {ticket.orderReference}
                        </span>
                      ) : null}
                      {lastMsg ? (
                        <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-ink/65">
                          <span className="font-medium text-ink/80">
                            {lastMsg.author === "customer" ? "You: " : "OBT: "}
                          </span>
                          {lastMsg.body}
                        </p>
                      ) : null}
                      <div className="tabular mt-2 flex items-center justify-between text-[10px] text-ink/50">
                        <span>
                          {ticket.messages.length}{" "}
                          {ticket.messages.length === 1 ? "message" : "messages"}
                        </span>
                        <span>Updated {formatShortDate(ticket.updatedAt)}</span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* RIGHT 7 COLS: ACTIVE CHAT THREAD OR NEW COMPOSER */}
        <section className="overflow-hidden rounded-2xl border border-black/[0.09] bg-white shadow-[0_1px_3px_rgba(14,14,14,0.04)] lg:col-span-7">
          {activeTicket ? (
            <div className="flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.08] bg-bone/40 px-5 py-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-serif text-xl tracking-tight text-ink">
                      {activeTicket.subject}
                    </h2>
                    {activeTicket.orderReference && activeTicket.orderId ? (
                      <Link
                        href={`/account/orders/${activeTicket.orderId}`}
                        className="rounded-md bg-white px-2 py-0.5 font-mono text-xs font-semibold text-ink ring-1 ring-black/12 hover:bg-bone"
                      >
                        {activeTicket.orderReference} ↗
                      </Link>
                    ) : activeTicket.orderReference ? (
                      <span className="rounded-md bg-white px-2 py-0.5 font-mono text-xs font-semibold text-ink ring-1 ring-black/12">
                        {activeTicket.orderReference}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-xs text-ink/55">
                    Direct thread with One Body Temple Support
                  </p>
                </div>
                <AccountStatusBadge status={activeTicket.status} />
              </div>

              <div className="max-h-[420px] space-y-3 overflow-y-auto p-5">
                {activeTicket.messages.map((msg) => {
                  const mine = msg.author === "customer";
                  return (
                    <div
                      key={msg._id}
                      className={`flex ${mine ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[86%] rounded-2xl px-4 py-3 text-sm ${
                          mine
                            ? "bg-ink text-white"
                            : "border border-black/10 bg-[#F8F7F4] text-ink"
                        }`}
                      >
                        <div
                          className={`flex items-center justify-between gap-4 text-[10px] ${
                            mine ? "text-white/65" : "text-ink/55"
                          }`}
                        >
                          <span className="font-semibold uppercase tracking-wider">
                            {mine ? "You" : "One Body Temple"}
                          </span>
                          <span className="tabular">{formatDateTime(msg.createdAt)}</span>
                        </div>
                        <p className="mt-1.5 whitespace-pre-wrap text-[13px] leading-6">
                          {msg.body}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form
                action={async (formData) => {
                  if (!onReplyTicket) return;
                  setSubmitting(true);
                  try {
                    await onReplyTicket(activeTicket._id, formData);
                    setReplyText("");
                  } finally {
                    setSubmitting(false);
                  }
                }}
                className="border-t border-black/[0.08] bg-[#F8F7F4] p-4"
              >
                <div className="flex gap-2">
                  <input
                    name="body"
                    required
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write a reply to One Body Temple…"
                    aria-label="Write a reply"
                    className="h-11 flex-1 rounded-xl border border-black/15 bg-white px-3.5 text-sm text-ink outline-none transition focus:border-ink focus:ring-2 focus:ring-ink/12"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-11 shrink-0 rounded-xl bg-ink px-5 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition hover:bg-black disabled:opacity-45"
                  >
                    {submitting ? "Sending…" : "Send reply"}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <form
              action={async (formData) => {
                setSubmitting(true);
                setSentNotice("");
                try {
                  if (onCreateTicket) {
                    await onCreateTicket(formData);
                  }
                  setBody("");
                  setSentNotice("Conversation opened. Our team has your message.");
                } finally {
                  setSubmitting(false);
                }
              }}
              className="space-y-4 p-6"
            >
              <div className="border-b border-black/[0.08] pb-3.5">
                <h2 className="font-serif text-2xl tracking-tight text-ink">
                  Start a conversation
                </h2>
                <p className="mt-0.5 text-xs text-ink/60">
                  Attach an order if relevant so our team can pull up your items immediately.
                </p>
              </div>

              <input type="hidden" name="email" value={email} />

              {orderOptions.length > 1 ? (
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-ink">Related order</span>
                  <SelectMenu
                    key={selectedOrderId}
                    name="orderId"
                    variant="store"
                    defaultValue={selectedOrderId}
                    options={orderOptions}
                  />
                </div>
              ) : null}

              <label className="block text-xs font-semibold text-ink">
                Subject
                <input
                  name="subject"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Sizing question, delivery check, or order help…"
                  className="mt-1.5 h-11 w-full rounded-xl border border-black/15 bg-[#F8F7F4] px-3.5 text-sm font-normal text-ink outline-none transition focus:border-ink focus:bg-white focus:ring-2 focus:ring-ink/12"
                />
              </label>

              <label className="block text-xs font-semibold text-ink">
                How can we help?
                <textarea
                  name="body"
                  required
                  minLength={2}
                  rows={5}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Share the details, size needed, or question…"
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-[#F8F7F4] p-3.5 text-sm font-normal text-ink outline-none transition focus:border-ink focus:bg-white focus:ring-2 focus:ring-ink/12"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-ink/55">
                  Replies go to <strong className="font-medium text-ink">{email || "your account email"}</strong>
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-11 rounded-xl bg-ink px-6 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition hover:bg-black active:translate-y-px disabled:opacity-45"
                >
                  {submitting ? "Sending…" : "Send to OBT Support"}
                </button>
              </div>

              {sentNotice ? (
                <p className="rounded-xl bg-bone px-3.5 py-2.5 text-xs font-medium text-ink">
                  {sentNotice}
                </p>
              ) : null}
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
