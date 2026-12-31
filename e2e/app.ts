import { expect, type Page } from "@playwright/test";
import { makeZip, messageJson, type FakeMessage } from "../src/import/fixtures";

/** Chữ trên màn hình mà các bài thử dựa vào. Đổi giao diện thì chỉ sửa ở đây. */
export const TEXT = {
  sample: /xem thử/i,
  haveFile: /có file rồi/i,
  pickFile: "Chọn file tin nhắn",
  confirmChat: /Linh/,
  swap: "Ngược rồi, đổi chỗ hai người",
  open: /nhận lá thư/i,
  todayLetter: /mở thư hôm nay/i,
  letter: "Lá thư hôm nay",
  closeLetter: "Đóng thư",
  readAgain: /đọc lại/i,
  hide: "Đừng gửi lại lá này",
  hideSure: "Chạm lần nữa để ẩn lá này",
  hurry: "Chạm để đọc nhanh hơn",
  album: "Album",
  menu: "Tùy chọn",
  saveBackup: "Lưu bản dự phòng",
  restore: "Mở cuốn này",
  sections: "Các phần",
  brokenZip: "File chưa tải xong",
  wrongFile: "Đây không phải file tin nhắn",
  pickAnother: "Chọn file khác",
};

const DAY = 864e5;

/** Mỗi ngày một đoạn chat đủ dài để thành thư, tin cuối là hôm qua. */
export async function smallExport(days = 40) {
  const messages: FakeMessage[] = [];
  for (let d = days; d >= 1; d--) {
    const t = Date.now() - d * DAY;
    messages.push(
      { from: "Linh Trần", t, text: `Chào buổi sáng ngày ${d}, dậy chưa thế` },
      { from: "Minh Vũ", t: t + 6e4, text: `Dậy rồi, hôm nay mình đi cà phê số ${d} nhé` },
      { from: "Linh Trần", t: t + 12e4, text: `Đi chứ, quán số ${d} có bánh ngon lắm` },
    );
  }
  const file = await makeZip({
    "your_instagram_activity/messages/inbox/linh_1/message_1.json": messageJson(
      "linh_1",
      ["Linh Trần", "Minh Vũ"],
      messages,
    ),
  });
  return { name: file.name, mimeType: "application/zip", buffer: await bytes(file) };
}

const bytes = async (file: Blob) => Buffer.from(await file.arrayBuffer());

export async function chooseFile(
  page: Page,
  file: { name: string; mimeType: string; buffer: Buffer },
) {
  await page.getByRole("button", { name: TEXT.haveFile }).click();
  await page.getByLabel(TEXT.pickFile).setInputFiles(file);
}

export async function importSmallChat(page: Page, url = "./") {
  await page.goto(url);
  await chooseFile(page, await smallExport());
  await page.getByRole("button", { name: TEXT.confirmChat }).click();
  await page.getByRole("button", { name: TEXT.open }).click();
  await expectBook(page);
}

export async function expectBook(page: Page) {
  await expect(page.getByRole("navigation", { name: TEXT.sections, exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: /Linh|Trần/ })).toBeVisible();
}

/** Mở lá thư hôm nay, chờ tin nhắn hiện ra rồi đóng lại. */
export async function readTodayLetter(page: Page) {
  await page.getByRole("button", { name: TEXT.todayLetter }).click();
  const letter = page.getByRole("dialog", { name: TEXT.letter });
  await expect(letter.locator("button.bubble").first()).toBeVisible();
  await letter.getByRole("button", { name: TEXT.closeLetter }).click();
  await expect(letter).toBeHidden();
}

export async function expectLetterKept(page: Page) {
  await expect(page.getByRole("button", { name: TEXT.readAgain })).toBeVisible();
  await page.getByRole("link", { name: TEXT.album }).click();
  await expect(page.locator(".album").getByRole("button")).toHaveCount(1);
}

/** Câu đại diện của các lá trong album. */
export async function albumLetters(page: Page) {
  await page.getByRole("link", { name: TEXT.album }).click();
  await expect(page.getByRole("heading", { name: TEXT.album })).toBeVisible();
  return page.locator(".album").getByRole("button").allTextContents();
}

/** Trang không được rộng hơn màn hình, nếu không sẽ bị kéo ngang. */
export async function expectFitsScreen(page: Page) {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBeLessThanOrEqual(0);
}
