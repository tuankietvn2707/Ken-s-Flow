import { StudentCurriculum, CurriculumUnit } from '../../types';

export function compressImageFileToDataUrl(
  file: File,
  maxDim = 1200,
  quality = 0.85
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        } else {
          resolve(reader.result as string);
        }
      };
      img.onerror = () => resolve(reader.result as string);
      img.src = reader.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function recalculateCurriculumProgress(
  currentCurr: StudentCurriculum,
  updatedUnits: CurriculumUnit[]
): { updatedCurr: StudentCurriculum; justCompletedAll: boolean } {
  const completedCount = updatedUnits.filter((u) => u.completed).length;
  const totalCount = updatedUnits.length;
  const justCompletedAll =
    completedCount === totalCount && totalCount > 0 && currentCurr.completedUnits < totalCount;

  const updatedCurr: StudentCurriculum = {
    ...currentCurr,
    units: updatedUnits,
    completedUnits: completedCount,
    totalUnits: totalCount,
    status: completedCount === totalCount ? 'completed' : 'in_progress',
    updatedAt: new Date().toISOString(),
  };

  return { updatedCurr, justCompletedAll };
}
