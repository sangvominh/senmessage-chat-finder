export const formatNumber = (n: number) => n.toLocaleString("vi-VN");

export const removeAccentsLower = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase();
