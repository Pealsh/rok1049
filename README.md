# 1049王国 データ

Rise of Kingdoms 王国1049のメンバーデータを日本語で見るページ。`data/` の CSV を差し替えると、ページを開き直したときに新しい数字になります。

- 毎日: ChatGPT に `chatgpt_prompt.md` の文を送り、できた CSV を `data/` に上書きアップロード
- 毎週: 集結ランキングの画像を ChatGPT に送り、`data/rally.csv`（列: week,rank,name,count、week は 2026-12-15 の形）に行を足してもらう
- テスト: `node --test test_app.js`
