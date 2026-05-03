'use client'

import { useState, KeyboardEvent } from 'react'

interface TagInputProps {
  value: string[]
  onChange: (tags: string[]) => void
  placeholder?: string
  label?: string
}

export default function TagInput({ value, onChange, placeholder = 'Введите технологию...', label }: TagInputProps) {
  const [inputValue, setInputValue] = useState('')

  function addTag() {
    const trimmed = inputValue.trim()
    if (trimmed && !value.includes(trimmed)) {
      onChange([...value, trimmed])
    }
    setInputValue('')
  }

  function removeTag(tag: string) {
    onChange(value.filter((t) => t !== tag))
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault()
      addTag()
    } else if (e.key === 'Backspace' && inputValue === '' && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }

  return (
    <div className="flex flex-col gap-1">
      {label && (
        <span className="text-sm font-medium">{label}</span>
      )}
      {/* Match HeroUI's input field appearance */}
      <div
        className="flex flex-wrap gap-1.5 min-h-10 w-full rounded-field border bg-field px-3 py-2 shadow-field transition-colors focus-within:border-[var(--color-field-border-focus)]"
        style={{ borderWidth: 'var(--border-width-field)', borderColor: 'var(--color-field-border)' }}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-md bg-default px-2 py-0.5 text-sm font-medium"
          >
            {tag}
            <button
              type="button"
              onClick={() => removeTag(tag)}
              className="text-muted hover:text-foreground leading-none outline-none"
              aria-label={`Удалить ${tag}`}
            >
              ×
            </button>
          </span>
        ))}
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={value.length === 0 ? placeholder : ''}
          className="flex-1 min-w-24 outline-none bg-transparent text-sm text-field-foreground placeholder:text-field-placeholder"
        />
      </div>
      <span className="text-xs text-muted px-1">Enter — добавить, Backspace — удалить последний</span>
    </div>
  )
}
