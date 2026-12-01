import { useState } from 'react';
import { TextField } from '@/components/form/TextField';
import type { LevelOption } from '../../members/model';
import { FormSheet } from '../FormSheet';
import { useFormProblems } from '../useFormProblems';
import { MAX_LEVEL_NAME } from './limits';
import { useRenameLevel } from './useLevelMutations';
import { t } from '@/i18n';

/** Read when rendering, so the error summary follows the active language. */
const labels = () => ({ 'level-name': t.levels.name });
const FIELD_MAP = { name: 'level-name' };

/** Renames one level (US-03). A name another level already has is the API's refusal and is shown in the sheet. */
export function RenameLevelSheet({
  level,
  onRenamed,
  onClose,
  onCloseAutoFocus,
}: {
  level: LevelOption;
  onRenamed: (from: string, to: string) => void;
  onClose: () => void;
  onCloseAutoFocus: (event: Event) => void;
}) {
  const rename = useRenameLevel();
  const [name, setName] = useState(level.name);
  const { problems, fail, clear } = useFormProblems(rename.error, FIELD_MAP);

  const submit = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      fail({ 'level-name': t.levels.enterName });
      return;
    }
    clear();
    rename.mutate(
      { id: level.id, name: trimmed },
      {
        onSuccess: () => {
          onRenamed(level.name, trimmed);
        },
      },
    );
  };

  return (
    <FormSheet
      title={t.levels.renameTitle(level.name)}
      description={t.levels.renameBody}
      submitLabel={t.levels.saveName}
      pendingLabel={t.admin.saving}
      pending={rename.isPending}
      problems={problems}
      labels={labels()}
      onSubmit={submit}
      onClose={onClose}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <TextField
        id="level-name"
        label={t.levels.name}
        maxLength={MAX_LEVEL_NAME}
        required
        value={name}
        error={problems?.fields['level-name']}
        onChange={(event) => {
          setName(event.target.value);
        }}
      />
    </FormSheet>
  );
}
