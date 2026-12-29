// For text fields with several lines, where Enter starts a new one: Ctrl + Enter or ⌘ + Enter sends the form
export function submitOnShortcut(e: React.KeyboardEvent<HTMLTextAreaElement>) {
  if (e.key !== "Enter" || !(e.ctrlKey || e.metaKey)) return;
  e.preventDefault();
  e.currentTarget.form?.requestSubmit();
}
