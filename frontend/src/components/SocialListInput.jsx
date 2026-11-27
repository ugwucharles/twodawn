import { Plus, X } from 'lucide-react';

function SocialListInput({
  idPrefix,
  label,
  icon,
  prefix,
  values = [''],
  onChange,
  placeholder,
  addLabel = 'Add another',
  disabled = false,
  inputType = 'text',
  sanitize,
}) {
  const rows = values.length > 0 ? values : [''];

  const handleRowChange = (index, rawValue) => {
    const nextValue = sanitize ? sanitize(rawValue) : rawValue;
    const next = rows.map((item, idx) => (idx === index ? nextValue : item));
    onChange(next);
  };

  const handleAddRow = () => {
    onChange([...rows, '']);
  };

  const handleRemoveRow = (index) => {
    if (rows.length <= 1) {
      onChange(['']);
      return;
    }
    onChange(rows.filter((_, idx) => idx !== index));
  };

  return (
    <div>
      <label htmlFor={`${idPrefix}-0`} className="block text-sm font-semibold text-gray-700 mb-1.5">
        <span className="flex items-center gap-2">
          {icon}
          {label}
        </span>
      </label>

      <div className="space-y-2">
        {rows.map((val, index) => (
          <div key={`${idPrefix}-${index}`} className="flex items-center gap-2">
            <div className="flex flex-1 min-w-0 rounded-xl overflow-hidden border border-gray-200 shadow-sm bg-white focus-within:ring-2 focus-within:ring-purple-400">
              {prefix && (
                <span className="inline-flex items-center px-3 text-gray-400 text-sm bg-gray-50 border-r border-gray-200 shrink-0">
                  {prefix}
                </span>
              )}
              <input
                type={inputType}
                id={`${idPrefix}-${index}`}
                value={val}
                onChange={(e) => handleRowChange(index, e.target.value)}
                className="w-full min-w-0 px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none"
                placeholder={placeholder}
                disabled={disabled}
              />
            </div>

            {(rows.length > 1 || val.trim() !== '') && (
              <button
                type="button"
                onClick={() => handleRemoveRow(index)}
                disabled={disabled}
                title="Remove"
                className="p-2.5 rounded-xl border border-gray-200 text-gray-400 hover:text-red-500 hover:border-red-200 hover:bg-red-50 transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={handleAddRow}
        disabled={disabled}
        className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#7c3aed] hover:text-[#6d28d9] transition-colors disabled:opacity-50"
      >
        <Plus className="w-3.5 h-3.5" />
        {addLabel}
      </button>
    </div>
  );
}

export default SocialListInput;
