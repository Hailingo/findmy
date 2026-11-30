'use client';

import { createContext, useContext } from 'react';

// Lets the Input/Select inside a Field know the field is invalid.
const FieldInvalidContext = createContext(false);

export const FieldInvalidProvider = FieldInvalidContext.Provider;
export const useFieldInvalid = () => useContext(FieldInvalidContext);

/** Shared by Input and Select; red border when inside an invalid Field. */
export const controlClassName =
  'w-full rounded border border-neutral-300 px-3 py-2 text-sm aria-invalid:border-red-500 aria-invalid:outline-red-500';
