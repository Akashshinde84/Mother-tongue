import { Field } from "./UI.jsx";

export default function LanguageSelect({
  id,
  label,
  value,
  onChange,
  languages = [],
  disabled = false,
}) {
  const legacy =
    value && !languages.some((language) => language.name === value);
  return (
    <Field id={id} label={label}>
      <select
        id={id}
        name={id}
        required
        value={value}
        onChange={onChange}
        disabled={disabled}
      >
        <option value="">Choose a language</option>
        {legacy && <option value={value}>{value} (current selection)</option>}
        {languages.map((language) => (
          <option key={language.code} value={language.name}>
            {language.name}
            {language.native_name !== language.name
              ? ` · ${language.native_name}`
              : ""}
          </option>
        ))}
      </select>
    </Field>
  );
}
