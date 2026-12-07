/** Bỏ dấu, chữ thường để tìm không phân biệt dấu: "phuc" khớp "Phúc" */
export const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
