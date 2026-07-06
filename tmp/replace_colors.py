import re

with open('src/components/StudentPortal.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Define mapping
replacements = [
    ('violet-950', 'sky-950'),
    ('violet-900', 'sky-800'),
    ('violet-800', 'sky-700'),
    ('violet-700', 'sky-600'),
    ('violet-600', 'sky-500'),
    ('violet-500', 'sky-500'),
    ('violet-400', 'sky-400'),
    ('violet-300', 'sky-300'),
    ('violet-200', 'sky-200'),
    ('violet-100', 'sky-100'),
    ('violet-50', 'sky-50'),
    ('indigo-950', 'teal-950'),
    ('indigo-900', 'teal-800'),
    ('indigo-800', 'teal-700'),
    ('indigo-700', 'teal-600'),
    ('indigo-600', 'teal-500'),
    ('indigo-500', 'teal-500'),
    ('indigo-400', 'teal-400'),
    ('indigo-300', 'teal-300'),
    ('indigo-200', 'teal-200'),
    ('indigo-100', 'teal-100'),
    ('indigo-50', 'teal-50'),
]

for src, dst in replacements:
    content = content.replace(src, dst)

with open('src/components/StudentPortal.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("Replacement complete.")
