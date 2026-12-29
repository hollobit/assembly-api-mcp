import { describe, it, expect } from "vitest";
import { cleanRow, cleanText, decodeEntities } from "../../src/api/text.js";

describe("cleanText — 엔티티", () => {
  it.each([
    ["이름 엔티티", "예산&middot;결산 &ldquo;심사&rdquo;", "예산·결산 “심사”"],
    ["10진 엔티티", "&#44397;&#54924;", "국회"],
    ["16진 엔티티", "&#xAD6D;&#Xd68c;", "국회"],
    ["이중 인코딩", "A &amp;middot; B &amp;amp; C", "A · B & C"],
    ["프로토타입 속성 이름은 엔티티가 아니다", "&constructor; &toString;", "&constructor; &toString;"],
    ["모르는 엔티티는 그대로", "a &unknown; b", "a &unknown; b"],
    ["범위 밖 코드포인트는 그대로", "&#x110000; &#0;", "&#x110000; &#0;"],
  ])("%s", (_label, input, expected) => {
    expect(cleanText(input)).toBe(expected);
  });

  it("decodeEntities는 한 겹만 푼다", () => {
    expect(decodeEntities("&amp;lt;p&amp;gt;")).toBe("&lt;p&gt;");
  });
});

describe("cleanText — 태그", () => {
  it("알려진 태그는 지우고 내용은 남긴다", () => {
    expect(cleanText('<span style="color:red">가</span><strong>나</strong><a href="/x">다</a>')).toBe("가나다");
  });

  it("블록 태그는 줄바꿈이 된다", () => {
    expect(cleanText("<p>첫째</p><p>둘째<br/>셋째</p>")).toBe("첫째\n둘째\n셋째");
  });

  it("잘못 쓴 </br>도 줄바꿈이 된다", () => {
    expect(cleanText("가</br>나")).toBe("가\n나");
  });

  it.each(["a<b and c>d", "x <i 그리고 j> y"])("부등호가 든 평문은 보존한다: %s", (input) => {
    expect(cleanText(input)).toBe(input);
  });

  it("속성이 여럿인 태그와 스스로 닫는 태그를 지운다", () => {
    expect(cleanText('<img src="a.png" alt="그림"/>가<td colspan=2 class="x">나</td>')).toBe("가나");
  });

  it("인코딩된 태그와 이중 인코딩된 태그도 지운다", () => {
    expect(cleanText("&lt;p&gt;본문&lt;/p&gt;")).toBe("본문");
    expect(cleanText("&amp;lt;p&amp;gt;본문&amp;lt;/p&amp;gt;")).toBe("본문");
  });

  it("style/script는 내용까지 지운다", () => {
    expect(cleanText("<style>p{color:red}</style>본문<script>x()</script>")).toBe("본문");
  });

  it("CDATA 표시만 지운다", () => {
    expect(cleanText("<![CDATA[발언 내용]]>")).toBe("발언 내용");
  });

  it.each(["<개정>", "도로교통법 <개정 2024.1.1> 제3조", "&lt;신설&gt;"])(
    "태그가 아닌 꺾쇠 표기는 보존한다: %s",
    (input) => {
      expect(cleanText(input)).toBe(decodeEntities(input));
    },
  );
});

describe("cleanText — 공백과 URL", () => {
  it("CRLF·줄끝 공백·연속 빈 줄·양끝 공백을 정리한다", () => {
    expect(cleanText("  가 \t\r\n나\r다\n\n\n\n라   ")).toBe("가\n나\n다\n\n라");
  });

  it("URL은 엔티티만 푼다", () => {
    expect(cleanText("https://x.kr/v?a=1&amp;b=<b>2</b>")).toBe("https://x.kr/v?a=1&b=<b>2</b>");
  });

  it("빈 문자열은 그대로다", () => {
    expect(cleanText("")).toBe("");
  });
});

describe("cleanRow", () => {
  it("문자열만 정리하고 원본은 바꾸지 않는다", () => {
    const row = { A: "&lt;b&gt;가&lt;/b&gt;", N: 3, Z: null };
    expect(cleanRow(row)).toEqual({ A: "가", N: 3, Z: null });
    expect(row.A).toBe("&lt;b&gt;가&lt;/b&gt;");
  });
});
