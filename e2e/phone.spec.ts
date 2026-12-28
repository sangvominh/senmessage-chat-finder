import { expect, test } from "@playwright/test";
import { preview } from "vite";
import {
  chooseFile,
  expectBook,
  expectFitsScreen,
  expectLetterKept,
  importSmallChat,
  readTodayLetter,
  smallExport,
  TEXT,
} from "./app";

let errors: string[];
test.beforeEach(({ page }) => {
  errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
});
test.afterEach(() => {
  expect(errors, "lỗi JavaScript trong trang").toEqual([]);
});

test("mở lần đầu: thấy tiêu đề, nút xem thử và nút nhập file", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: TEXT.sample })).toBeInViewport();
  await expect(page.getByRole("button", { name: TEXT.haveFile })).toBeVisible();
  await expectFitsScreen(page);
});

test("xem thử: vào được cuốn mẫu và đi hết các phần", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: TEXT.sample }).click();
  const tabs = page.getByRole("navigation", { name: TEXT.sections, exact: true });
  await expect(tabs).toBeVisible();
  const names = await tabs.getByRole("link").allTextContents();
  expect(names.length).toBeGreaterThan(1);
  for (const name of names) {
    const link = tabs.getByRole("link", { name });
    await link.click();
    await expect(link).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("main")).not.toBeEmpty();
    await expectFitsScreen(page);
  }
});

test("xem thử: mở lá thư hôm nay rồi thấy nó trong album", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: TEXT.sample }).click();
  await readTodayLetter(page);
  await expectLetterKept(page);
});

test("nhập file zip nhỏ, mở thư, tải lại trang: tin và thư vẫn còn", async ({ page }) => {
  await importSmallChat(page);
  await expectFitsScreen(page);
  await readTodayLetter(page);
  await page.reload();
  await expectBook(page);
  await expectLetterKept(page);
});

test("mất mạng: app và tin nhắn vẫn mở được", async ({ page }) => {
  // Tắt hẳn máy chủ, vì chế độ ngoại tuyến giả lập của WebKit không chạy được với sw.js.
  const server = await preview({ preview: { port: 0 }, logLevel: "silent" });
  const url = server.resolvedUrls?.local[0] ?? "";
  try {
    await importSmallChat(page, url);
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  } finally {
    await server.close();
  }
  await expect(fetch(url)).rejects.toThrow();
  await page.goto(url);
  await expectBook(page);
});

test("file zip tải dở: báo lỗi và cho chọn lại", async ({ page }) => {
  const file = await smallExport();
  await page.goto("./");
  await chooseFile(page, { ...file, buffer: file.buffer.subarray(0, file.buffer.length / 2) });
  await expect(page.getByRole("heading", { name: TEXT.brokenZip })).toBeVisible();
  await expect(page.getByRole("button", { name: TEXT.pickAnother })).toBeInViewport();
  await page.getByLabel(TEXT.pickFile).setInputFiles(file);
  await expect(page.getByRole("button", { name: TEXT.confirmChat })).toBeVisible();
});

test("file không phải của Instagram: nói rõ là sai file", async ({ page }) => {
  await page.goto("./");
  await chooseFile(page, {
    name: "anh.png",
    mimeType: "image/png",
    buffer: Buffer.from("không phải tin nhắn"),
  });
  await expect(page.getByRole("heading", { name: TEXT.wrongFile })).toBeVisible();
});
