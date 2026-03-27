/** Short Thai tip for a single meal based on estimated protein (g). */
export function mealAiAdvice(protein: number): string {
  if (protein >= 35) {
    return "มื้อนี้โปรตีนแน่นอยู่ เก็บแรงไว้ซ้อมต่อได้เลย";
  }
  if (protein >= 20) {
    return "โปรตีนกลางๆ ถ้ายังไม่ถึงเป้าวันนี้ หาของกินเสริมอีกมื้อ";
  }
  return "มื้อนี้โปรตีนน้อยไปสำหรับสายสร้างกล้าม ครั้งหน้าลองเพิ่มไข่ต้มหรืออกไก่ย่าง";
}

/** Daily macro summary + blunt motivating Thai advice. */
export function dailyAdviceThai(totalProtein: number, proteinGoal: number): string {
  if (totalProtein >= proteinGoal) {
    return `ครบเป้าโปรตีนแล้ววันนี้ (${totalProtein.toFixed(0)}g / ${proteinGoal}g) — เก่งมาก อย่าให้คาร์บหลุดจนเกินไปก็พอ`;
  }
  const gap = proteinGoal - totalProtein;
  return `ยังขาดโปรตีนอีกประมาณ ${gap.toFixed(0)}g ถึง ${proteinGoal}g — หยุดแอบกินแต่ของจืดๆ แล้วไปจัดของจริง: ไข่ต้ม 2–3 ฟอง, อกไก่ย่าง, โยเกิร์ตกรีก, หรือเชคโปรตีนที่ 7-11 แก้วหนึ่งก่อนนอน อย่าให้กล้ามรอนาน`;
}
