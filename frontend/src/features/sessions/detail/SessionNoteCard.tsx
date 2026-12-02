import { MessageSquareTextIcon } from 'lucide-react';
import { type SubmitEvent, useEffect, useId, useRef, useState } from 'react';
import { ApiError } from '@/api/errors';
import { ErrorAlert } from '@/components/ErrorAlert';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { t } from '@/i18n';
import { formatDateTime } from '@/lib/lisbon';
import { MAX_NOTE, type SessionDetails } from './model';
import { useRemoveNote, useWriteNote } from './useSessionDetails';

/**
 * The coach's message for the session. Everyone who opens the session reads it; the session's coach or an administrator
 * (`canEditNote`, as the API says) can add, edit or remove it. The API refuses anyone else whatever this screen offers.
 */
export function SessionNoteCard({
  details,
  onDone,
}: {
  details: SessionDetails;
  onDone: (notice: string) => void;
}) {
  const headingId = useId();
  const [editing, setEditing] = useState(false);
  const remove = useRemoveNote(details.id);
  const { note, canEditNote } = details;

  if (!note && !canEditNote) return null;

  return (
    <section
      aria-labelledby={headingId}
      className="grid gap-3 surface p-4 border-l-4 border-l-primary"
    >
      <h2 id={headingId} className="flex items-center gap-2 text-lg font-semibold">
        <MessageSquareTextIcon className="size-5 text-primary" aria-hidden="true" />
        {t.sessionDetail.note}
      </h2>

      {editing ? (
        <NoteEditor
          sessionId={details.id}
          initial={note?.text ?? ''}
          onCancel={() => {
            setEditing(false);
          }}
          onSaved={() => {
            setEditing(false);
            onDone(t.sessionDetail.saved);
          }}
        />
      ) : (
        <>
          {note ? (
            <div className="grid gap-1">
              <p className="whitespace-pre-line break-words">{note.text}</p>
              <p className="text-xs text-muted-foreground">
                {t.sessionDetail.noteBy(note.authorName, formatDateTime(note.updatedAt))}
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{t.sessionDetail.noNote}</p>
          )}
          {remove.error && <ErrorAlert error={remove.error} />}
          {canEditNote && (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                className="h-11"
                onClick={() => {
                  setEditing(true);
                }}
              >
                {note ? t.sessionDetail.editNote : t.sessionDetail.addNote}
              </Button>
              {note && (
                <Button
                  variant="ghost"
                  className="h-11 text-destructive"
                  disabled={remove.isPending}
                  onClick={() => {
                    remove.mutate(undefined, {
                      onSuccess: () => {
                        onDone(t.sessionDetail.removed);
                      },
                    });
                  }}
                >
                  {remove.isPending ? t.sessionDetail.removing : t.sessionDetail.removeNote}
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}

function NoteEditor({
  sessionId,
  initial,
  onCancel,
  onSaved,
}: {
  sessionId: string;
  initial: string;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const write = useWriteNote(sessionId);
  const [text, setText] = useState(initial);
  const [missing, setMissing] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const fieldId = useId();
  const hintId = useId();
  const errorId = useId();

  // The API names the note itself (a 422 with `fields`): that is a field problem; anything else is the form's.
  const apiError = write.error instanceof ApiError ? write.error : null;
  const apiNamesNote = apiError?.fields.some((name) => ['note', 'text'].includes(name)) === true;
  const fieldError = missing
    ? t.sessionDetail.noteRequired
    : apiError && apiNamesNote
      ? apiError.status === 422
        ? apiError.message
        : t.errors.fieldNotValid
      : undefined;

  useEffect(() => {
    field.current?.focus();
  }, []);

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = text.trim();
    if (trimmed === '') {
      setMissing(true);
      field.current?.focus();
      return;
    }
    write.mutate(trimmed, { onSuccess: onSaved });
  };

  return (
    <form noValidate method="post" onSubmit={submit} className="grid gap-3">
      <div className="grid gap-2">
        <Label htmlFor={fieldId}>{t.sessionDetail.noteLabel}</Label>
        <Textarea
          id={fieldId}
          ref={field}
          rows={4}
          value={text}
          maxLength={MAX_NOTE}
          aria-invalid={fieldError ? true : undefined}
          aria-describedby={fieldError ? `${hintId} ${errorId}` : hintId}
          onChange={(event) => {
            setText(event.target.value);
            setMissing(false);
          }}
        />
        <div className="flex justify-between gap-2 text-xs text-muted-foreground">
          <p id={hintId}>{t.sessionDetail.noteHint}</p>
          <p aria-hidden="true">{t.sessionDetail.noteCount(text.length, MAX_NOTE)}</p>
        </div>
        {fieldError && (
          <p id={errorId} className="text-sm text-destructive">
            {fieldError}
          </p>
        )}
      </div>
      {write.error && !apiNamesNote && <ErrorAlert error={write.error} />}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="h-11" disabled={write.isPending}>
          {write.isPending ? t.sessionDetail.saving : t.sessionDetail.save}
        </Button>
        <Button type="button" variant="outline" className="h-11" onClick={onCancel}>
          {t.sessionDetail.cancel}
        </Button>
      </div>
    </form>
  );
}
