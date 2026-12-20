import { afterEach, mock, test } from "node:test";
import assert from "node:assert/strict";
import { sendMails } from "./mail";

const mail = { to: "kim@example.com", subject: "Freigegeben: Euro Step", text: "Hallo Kim" };

afterEach(() => {
  mock.restoreAll();
  delete process.env.RESEND_API_KEY;
  delete process.env.EMAIL_FROM;
});

function configure(status: number) {
  process.env.RESEND_API_KEY = "test-key";
  process.env.EMAIL_FROM = "Vault <vault@example.com>";
  return mock.method(globalThis, "fetch", async () => new Response("{}", { status }));
}

test("ohne Zugangsdaten wird nichts verschickt und nichts geworfen", async () => {
  const fetchMock = mock.method(globalThis, "fetch", async () => new Response("{}"));
  mock.method(console, "warn", () => {});
  await sendMails([mail]);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("eine Anfrage für alle Mails, keine ohne Empfänger", async () => {
  const fetchMock = configure(200);
  await sendMails([]);
  assert.equal(fetchMock.mock.callCount(), 0);
  await sendMails([mail, mail]);
  assert.equal(fetchMock.mock.callCount(), 1);
  const [, init] = fetchMock.mock.calls[0].arguments as unknown as [string, RequestInit];
  const sent = { from: "Vault <vault@example.com>", ...mail, to: [mail.to] };
  assert.deepEqual(JSON.parse(init.body as string), [sent, sent]);
});

test("ein Fehler des Anbieters kommt beim Aufrufer an", async () => {
  configure(422);
  await assert.rejects(sendMails([mail]), /HTTP 422/);
});
