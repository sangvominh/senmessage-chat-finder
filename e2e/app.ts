import { expect, type Page } from "@playwright/test";
import { makeZip, messageJson, type FakeMessage } from "../src/import/fixtures";

/** Chữ trên màn hình mà các bài thử dựa vào. Đổi giao diện thì chỉ sửa ở đây. */
export const TEXT = {
  sample: /xem thử/i,
  haveFile: /có file rồi/i,
  pickFile: "Chọn file tin nhắn",
  confirmChat: /Linh/,
  open: /xem recap/i,
  closeRecap: "Đóng recap",
  sections: "Các phần",
  brokenZip: "File chưa tải xong",
  wrongFile: "Đây không phải file Instagram",
  pickAnother: "Chọn file khác",
};

const DAY = 864e5;

/** Hai người nhắn mỗi ngày một ít, tin cuối là hôm qua. */
export async function smallExport(days = 40) {
  const messages: FakeMessage[] = [];
  for (let d = days; d >= 1; d--) {
    const t = Date.now() - d * DAY;
    messages.push(
      { from: "Linh Trần", t, text: `Chào buổi sáng ngày ${d}, dậy chưa thế` },
      { from: "Minh Vũ", t: t + 6e4, text: `Dậy rồi, hôm nay mình đi cà phê số ${d} nhé` },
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

export async function closeRecap(page: Page) {
  await page.getByRole("button", { name: TEXT.closeRecap }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
}

export async function chooseFile(
  page: Page,
  file: { name: string; mimeType: string; buffer: Buffer },
) {
  await page.getByRole("button", { name: TEXT.haveFile }).click();
  await page.getByLabel(TEXT.pickFile).setInputFiles(file);
}

/** Nhập xong thì recap tự mở, đóng lại để về cuốn kỷ niệm. */
export async function importSmallChat(page: Page) {
  await page.goto("./");
  await chooseFile(page, await smallExport());
  await page.getByRole("button", { name: TEXT.confirmChat }).click();
  await page.getByRole("button", { name: TEXT.open }).click();
  await closeRecap(page);
  await expectBook(page);
}

export async function expectBook(page: Page) {
  await expect(page.getByRole("navigation", { name: TEXT.sections })).toBeVisible();
  await expect(page.getByText(/Linh/).first()).toBeVisible();
}

/** Trang không được rộng hơn màn hình, nếu không sẽ bị kéo ngang. */
export async function expectFitsScreen(page: Page) {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBeLessThanOrEqual(0);
}
