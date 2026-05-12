# 設計構想 — 個人資產管理儀表板

## 三種設計方向

<response>
<text>
**方向一：奶油暖白 × 日式極簡（Cream Japandi）**

- **Design Movement**: Japandi（日本+斯堪地那維亞融合）
- **Core Principles**: 留白為主、溫暖質感、功能先行、無多餘裝飾
- **Color Philosophy**: 主色 #F5F0E8（奶油白）、卡片 #FDFAF4、強調色 #C4956A（焦糖棕）、文字 #3D3530（深棕）
- **Layout Paradigm**: 單欄流式佈局，頂部總覽卡片，下方資產列表，左右留白充足
- **Signature Elements**: 細線分隔、圓角卡片、焦糖色強調按鈕
- **Interaction Philosophy**: 按鈕有微縮放回饋，數字切換有淡入效果
- **Animation**: 卡片進場 stagger 30ms，數字顯示/隱藏 fade 200ms
- **Typography System**: Noto Serif TC（標題）+ Noto Sans TC（內文），對比鮮明
</text>
<probability>0.08</probability>
</response>

<response>
<text>
**方向二：奶油紙質 × 復古帳本（Cream Ledger）**

- **Design Movement**: Editorial / Analog Revival
- **Core Principles**: 帳本質感、手工感邊框、溫暖米黃底色
- **Color Philosophy**: #F8F3E3（羊皮紙）、#E8DFC8（深米）、#8B6F47（棕金）、#2C2416（深墨）
- **Layout Paradigm**: 全寬表格為主，頂部摘要橫條，類似傳統帳本排版
- **Signature Elements**: 虛線分隔、印章感標籤、手寫風字體點綴
- **Interaction Philosophy**: hover 時行高亮如螢光筆劃過
- **Animation**: 表格行 stagger 進場，hover 背景色 150ms 過渡
- **Typography System**: Playfair Display（標題）+ Noto Sans TC（表格）
</text>
<probability>0.07</probability>
</response>

<response>
<text>
**方向三：奶油卡片 × 現代儀表板（Cream Dashboard）**

- **Design Movement**: Modern Minimal Dashboard
- **Core Principles**: 卡片化資訊、清晰層次、溫暖底色、數據可讀性優先
- **Color Philosophy**: #F7F2EA（奶油底）、#FFFFFF（卡片白）、#B5845A（琥珀強調）、#4A3728（深棕文字）
- **Layout Paradigm**: 頂部總資產大卡片 + 分類小卡片網格 + 完整資產表格
- **Signature Elements**: 圓角大卡片、彩色分類點、進度條佔比
- **Interaction Philosophy**: 所有互動有 scale/shadow 回饋，數字隱藏有模糊效果
- **Animation**: 卡片 scale(0.97)→1 進場，數字模糊切換 300ms
- **Typography System**: Noto Serif TC（大標）+ Noto Sans TC（表格/說明）
</text>
<probability>0.09</probability>
</response>

---

## 選定方向：方向三 — 奶油卡片 × 現代儀表板

選擇理由：最符合用戶上傳的參考截圖風格（卡片式總覽 + 詳細表格），同時保持奶油暖白的質感，功能性與美觀性兼顧。
