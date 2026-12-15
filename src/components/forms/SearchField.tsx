import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import { Search, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

interface SearchFieldProps {
  /** The committed value (e.g. from the URL). */
  value: string;
  /** Called after typing pauses, and at once on Enter or clear. */
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  debounceMs?: number;
  maxLength?: number;
}

/**
 * A search box that waits for a pause in typing before searching, so each keystroke doesn't send a request.
 * Keeps its own text while typing and follows `value` when it changes from outside (e.g. back navigation).
 */
export function SearchField({
  value,
  onChange,
  label,
  placeholder,
  debounceMs = 300,
  maxLength = 200,
}: SearchFieldProps) {
  const [text, setText] = useState(value);
  const committed = useRef(value);
  const onChangeRef = useRef(onChange);
  useLayoutEffect(() => {
    onChangeRef.current = onChange;
  });

  // Follow outside changes without clobbering what the user is typing.
  useEffect(() => {
    if (value !== committed.current) {
      committed.current = value;
      setText(value);
    }
  }, [value]);

  useEffect(() => {
    const trimmed = text.trim();
    if (trimmed === committed.current) return;
    const timer = setTimeout(() => {
      committed.current = trimmed;
      onChangeRef.current(trimmed);
    }, debounceMs);
    return () => {
      clearTimeout(timer);
    };
  }, [text, debounceMs]);

  const commitNow = (next: string) => {
    setText(next);
    committed.current = next.trim();
    onChangeRef.current(next.trim());
  };

  return (
    <TextField
      type="search"
      label={label}
      placeholder={placeholder}
      value={text}
      onChange={(event) => {
        setText(event.target.value);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') commitNow(text);
        if (event.key === 'Escape' && text) {
          event.preventDefault();
          commitNow('');
        }
      }}
      fullWidth={false}
      slotProps={{
        htmlInput: { maxLength, enterKeyHint: 'search' },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <Search size={16} aria-hidden />
            </InputAdornment>
          ),
          endAdornment: text ? (
            <InputAdornment position="end">
              <IconButton
                size="small"
                edge="end"
                aria-label={`Clear ${label.toLowerCase()}`}
                onClick={() => {
                  commitNow('');
                }}
              >
                <X size={16} aria-hidden />
              </IconButton>
            </InputAdornment>
          ) : undefined,
        },
      }}
      sx={{
        minWidth: { sm: 260 },
        // The native clear button duplicates ours.
        '& input::-webkit-search-cancel-button': { display: 'none' },
      }}
    />
  );
}
