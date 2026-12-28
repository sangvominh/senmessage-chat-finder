import { expect, test } from "@playwright/test";
import {
  chooseFile,
  closeRecap,
  expectBook,
  expectFitsScreen,
  importSmallChat,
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
  await closeRecap(page);
  const links = page.getByRole("navigation", { name: TEXT.sections }).getByRole("link");
  await expect(links.first()).toBeVisible();
  for (const link of await links.all()) {
    await link.click();
    await expect(link).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("main")).not.toBeEmpty();
    await expectFitsScreen(page);
  }
});

test("nhập file zip nhỏ rồi tải lại trang: tin vẫn còn", async ({ page }) => {
  await importSmallChat(page);
  await expectFitsScreen(page);
  await page.reload();
  await expectBook(page);
});

test("mất mạng: app và tin nhắn vẫn mở được", async ({ page, context }) => {
  await importSmallChat(page);
  // Lần tải đầu tiên cài sw.js, xong mới ngắt mạng.
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.goto("./");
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
