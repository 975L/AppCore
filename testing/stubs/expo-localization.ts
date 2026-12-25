// The phone's languages, a French phone unless a test says otherwise
export const phone = { languages: ["fr"] };

export function getLocales() {
  return phone.languages.map((languageCode) => ({ languageCode, languageTag: languageCode }));
}
