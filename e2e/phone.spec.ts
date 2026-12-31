import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { preview } from "vite";
import {
  albumLetters,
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

test("ẩn một lá thư rồi tải lại: lá đó không quay lại", async ({ page }) => {
  await importSmallChat(page);
  await page.getByRole("button", { name: TEXT.todayLetter }).click();
  const letter = page.getByRole("dialog", { name: TEXT.letter });
  const hide = letter.getByRole("button", { name: TEXT.hide });
  await expect(async () => {
    if (await hide.isHidden()) await letter.getByText(TEXT.hurry).click({ timeout: 500 });
    await expect(hide).toBeVisible({ timeout: 100 });
  }).toPass();
  const line = await letter.locator("button.bubble").first().innerText();
  await hide.click();
  await letter.getByRole("button", { name: TEXT.hideSure }).click();
  await expect(letter).toBeHidden();

  await page.reload();
  await expectBook(page);
  expect(await albumLetters(page)).toEqual([]);
  await page.goto("./");
  await page.getByRole("button", { name: TEXT.todayLetter }).click();
  const first = letter.locator("button.bubble").first();
  await expect(first).toBeVisible();
  expect(await first.innerText()).not.toBe(line);
});

test("chạm thẳng vào tin để đọc nhanh, đọc xong chạm mới là bỏ vào hũ", async ({ page }) => {
  await importSmallChat(page);
  await page.getByRole("button", { name: TEXT.todayLetter }).click();
  const letter = page.getByRole("dialog", { name: TEXT.letter });
  const first = letter.locator("button.bubble").first();
  const hide = letter.getByRole("button", { name: TEXT.hide });
  await expect(first).toBeVisible();
  await expect(async () => {
    if (await hide.isHidden()) await first.click({ timeout: 500 });
    await expect(hide).toBeVisible({ timeout: 50 });
  }).toPass();
  await expect(letter.locator('[aria-pressed="true"]')).toHaveCount(0);
  await page.waitForTimeout(700);
  await first.click();
  await expect(first).toHaveAttribute("aria-pressed", "true");
});

test("lưu bản dự phòng rồi mở trên máy khác: album giống hệt", async ({ page, browser }) => {
  // Không có bảng chia sẻ thì app tải file về, bài thử mới lấy được file.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "canShare", { value: () => false });
  });
  await importSmallChat(page);
  await readTodayLetter(page);
  await page.getByRole("button", { name: TEXT.menu }).click();
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: TEXT.saveBackup }).click();
  const download = await downloading;
  const buffer = await readFile(await download.path());
  await page.reload();
  const before = await albumLetters(page);
  expect(before).toHaveLength(1);

  const other = await browser.newContext(test.info().project.use);
  try {
    const phone = await other.newPage();
    await phone.goto("./");
    await chooseFile(phone, {
      name: download.suggestedFilename(),
      mimeType: "application/json",
      buffer,
    });
    await phone.getByRole("button", { name: TEXT.restore }).click();
    await expectBook(phone);
    expect(await albumLetters(phone)).toEqual(before);
  } finally {
    await other.close();
  }
});

test("đổi chỗ hai người, nhập lại file cũ thì không nhân đôi tin", async ({ page }) => {
  const file = await smallExport();
  const choose = () => page.getByRole("button", { name: TEXT.confirmChat }).click();
  await page.goto("./");
  await chooseFile(page, file);
  await choose();
  const mine = page.getByLabel("Bạn", { exact: true });
  const before = await mine.inputValue();
  await page.getByRole("button", { name: TEXT.swap }).click();
  await expect(mine).not.toHaveValue(before);
  const swapped = await mine.inputValue();
  await page.getByRole("button", { name: TEXT.open }).click();
  await page.goto("./#album");
  const waiting = page.getByText(/lá đang chờ/);
  const count = await waiting.innerText();

  await page.goto("./#hom-nay");
  await page.getByRole("button", { name: TEXT.menu }).click();
  await page.getByRole("button", { name: "Nhập tin nhắn mới" }).click();
  await chooseFile(page, file);
  await choose();
  await expect(mine).toHaveValue(swapped);
  await expect(page.getByRole("button", { name: TEXT.swap })).toBeHidden();
  await page.getByRole("button", { name: TEXT.open }).click();
  await page.goto("./#album");
  await expect(waiting).toHaveText(count);
});

test("đọc xong thì hé lộ lá ngày mai, và hôm sau đúng là có lá mới", async ({ page }) => {
  // 23:55 đêm nay, để chỉ cần chờ vài phút là sang ngày mới.
  const late = new Date();
  late.setUTCHours(16, 55, 0, 0);
  await page.clock.install({ time: late });
  await importSmallChat(page);
  const teaser = page.locator(".sky-text p");
  await page.getByRole("button", { name: TEXT.todayLetter }).click();
  await page.getByRole("button", { name: TEXT.closeLetter }).click();
  await expect(teaser).toContainText("Ngày mai");
  const promised = (await teaser.innerText()).replace("Ngày mai", "");
  await page.clock.fastForward("10:00");
  await expect(page.getByRole("button", { name: TEXT.todayLetter })).toBeVisible();
  await expect(teaser).toContainText("Hôm nay");
  expect((await teaser.innerText()).replace("Hôm nay", "")).toBe(promised);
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
