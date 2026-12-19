// Pages shaped like cht.sgilibrary.org's 御書 pages, with made-up text.
// The real pages are copyrighted and never go in this repository.

type FakePage = {
  volume: string;
  page: number;
  number: string | null;
  title: string;
  date: string;
  age: string;
  recipient: string;
  first: number;
  last: number;
  classical: string[];
  vernacular: string[];
  next: number | null;
};

const href = (volume: string, page: number) =>
  `/letter_detail/${page}?volumes=${encodeURIComponent(volume)}`;

export function fakeGoshoPage(p: FakePage): string {
  const label = p.volume === "別冊" ? "別冊" : `第 ${p.volume} 冊`;
  const button = (target: number, text: string) =>
    `<button class="btnstyle bookbtn" type="button" onclick="location.href='${href(p.volume, target)}'">${text}</button>`;
  return `<!DOCTYPE html><html><body>
<div class="resultsec"><div class="oneset">
  <div class="resulttbox"><div class="pagetxt style2">${label}，第 ${p.page} 頁</div></div>
  <div class="rcon">
    <div class="bigtitle">${p.number ? `<span class="smallt">(${p.number})</span>` : ""}<span class="readtitle">${p.title}</span></div>
    <div class="resultcon"><div class="texttospeak1"><p>${p.classical.join("<br>")}</p></div></div>
    <div class="resultcon"><div class="texttospeak2"><p>${p.vernacular.join("<br>")}</p></div></div>
  </div>
  <div class="bookpage">
    ${button(p.first, "本篇的第一頁")}
    ${p.next ? button(p.next, "下一頁 ") : ""}
    ${button(p.last, "本篇的最後一頁")}
  </div>
  <div class="booktable"><table class="formtable">
    <tr><th>篇名</th><th>執筆年月日</th><th>聖壽</th><th>對告眾</th></tr>
    <tr><td>${p.title}</td><td>${p.date}</td><td>${p.age}</td><td>${p.recipient}</td></tr>
  </table></div>
</div></div>
</body></html>`;
}

export const NOT_FOUND = `<!DOCTYPE html><html><body><p class="title">目前暫無資料</p></body></html>`;
