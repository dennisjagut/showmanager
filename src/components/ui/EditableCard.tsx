"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Card } from "./Card";

/**
 * Card of a list that is mostly read: the form to add something and the buttons in <WhileEditing> only show after a tap
 * on the button at the top, until "Fertig".
 */
export function EditableCard({
  title,
  info,
  editLabel,
  form,
  children,
}: {
  title: React.ReactNode;
  // Next to the button, e.g. a count
  info?: React.ReactNode;
  editLabel: string;
  form: React.ReactNode;
  children: React.ReactNode;
}) {
  const t = useTranslations("common");
  const [editing, setEditing] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editing) formRef.current?.querySelector<HTMLElement>("input:not([type=hidden]), select")?.focus();
  }, [editing]);

  return (
    <div className="group/editable" data-editing={editing || undefined}>
      <Card
        title={title}
        actions={
          <div className="flex items-baseline gap-3">
            {info}
            <button
              type="button"
              onClick={() => setEditing(!editing)}
              aria-expanded={editing}
              className="btn-secondary px-2.5 py-1 text-xs whitespace-nowrap pointer-coarse:min-h-11"
            >
              {editing ? t("done") : editLabel}
            </button>
          </div>
        }
      >
        {editing && (
          <div ref={formRef} className="rounded-md bg-zinc-50 p-3 dark:bg-zinc-800/50">
            {form}
          </div>
        )}
        {children}
      </Card>
    </div>
  );
}

// Only shown while the EditableCard around it is being edited, e.g. the ✕ of a row
export function WhileEditing({ children }: { children: React.ReactNode }) {
  return <div className="hidden shrink-0 group-data-editing/editable:block">{children}</div>;
}
