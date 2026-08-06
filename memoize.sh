#!/bin/bash
components=("StudentManagement" "ClassTracker" "HomeworkManagement" "FinancialTracking" "SalaryTracker" "PersonalFinance")
for comp in "${components[@]}"; do
  file="src/components/$comp.tsx"
  if grep -q "export default function $comp" "$file"; then
    sed -i "s/export default function $comp/const $comp: React.FC<any> = /g" "$file"
    echo "" >> "$file"
    echo "export default React.memo($comp);" >> "$file"
    echo "Memoized $comp"
  fi
done
