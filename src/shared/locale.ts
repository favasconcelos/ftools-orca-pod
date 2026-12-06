/** Languages the plugin ships texts for. */
export type Locale = 'en' | 'es-ES' | 'pt-BR';

/**
 * Picks the text table for a locale Orca reports, by its language subtag.
 * @param tag Orca's BCP-47 UI language, such as `pt-BR` or `es-ES`.
 * @returns A shipped locale; English when the language has no table.
 */
export function resolveLocale(tag: string | undefined): Locale {
  const language = tag?.trim().toLowerCase().split(/[-_]/)[0];
  switch (language) {
    case 'es':
      return 'es-ES';
    case 'pt':
      return 'pt-BR';
    default:
      return 'en';
  }
}
