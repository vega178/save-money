import { useRef } from 'react';

/**
 * Returns the latest non-null value seen. Dialogs use it so their content stays
 * rendered during the close transition after the parent clears the selection.
 */
const useLastDefined = (value) => {
  const ref = useRef(value);
  if (value !== null && value !== undefined) ref.current = value;
  return ref.current;
};

export default useLastDefined;
