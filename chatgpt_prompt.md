（毎日、ChatGPT のエージェントモードに貼り付ける文）

Rise of Kingdoms の公式ツールから王国 1049 のデータを取り、下の形の CSV ファイル4つを作ってダウンロードできるようにしてください。ログインを求められたら、私がログインするまで待ってください。

## 1. メンバーの表（3つ）
https://rok-game-tools-global.lilith.com/statsExport/detail?locale=en を開きます。
- 画面右上の「Data updated to YYYY/MM/DD」の日付を D とします。
- 左上の日付欄を押すと「Select Time」が出ます。開始日→終了日→Confirm の順に押して期間を選びます。開いた直後の期間は表が0件のことがあるので、必ず選び直してください。
- 表は下までスクロールして、最後の人まで全員を取ってください。数字は「1.2M」のような省略ではなく、省略されていない数字にしてください。
- 表の下にある説明の行（人ではない行）は入れないでください。

作るファイル:
- members_snapshot.csv … 期間 D〜D（同じ日を2回押す）。列: id,name,power,max_power,as_of
- members_week.csv … 期間 Dの6日前〜D。列: id,name,power,max_power,kill,t1,t2,t3,t4,t5,dead,collect,help,from,to
- members_period.csv … 期間 Dの13日前〜D。列は members_week.csv と同じ

列の意味: id=総督ID、name=名前、power=戦力、max_power=最高戦力、kill=撃破ポイント、t1〜t5=T1〜T5の撃破数、dead=戦死、collect=資源採集量、help=同盟支援（援助）の回数、as_of/from/to=日付（2026-12-15 の形）。from と to は期間の開始日と終了日で、全部の行に同じ日付を入れてください。

## 2. 王国全体（1つ）
https://rok-game-tools-global.lilith.com/statsExport/total?locale=en を開きます。
- kingdom_1049.csv … 列: key,label,value,change,as_of
- 行は次の10個（key,label の順）: power,総戦力 / kill,撃破ポイント / dead,戦死 / collect,資源採集量 / t5,T5撃破 / t4,T4撃破 / t3,T3撃破 / t2,T2撃破 / t1,T1撃破 / latest_kvk_kill,直近KvKの撃破ポイント
- value は数字（5.8B なら 5800000000）、change は増加分の数字（なければ空）、as_of は D。

## 3. 最後に
3つの表の人数を教えてください。あわせて、撃破ポイント（kill）が T1×0.2 + T2×2 + T3×4 + T4×10 + T5×20 と合わない人がいれば教えてください。
