# -*- coding: utf-8 -*-
"""兩本社會課語音繪本的唯一原稿。

台詞照老師 2026-12-18 提供的原文，一段一頁（「第一站／第一關」併入下一段）。
segs：(說話者, 字幕文字[, 念法])；說話者 n=旁白、yu=小宇、cap=臺灣隊長。
kw：程式疊在圖上的關鍵字（AI 圖不放字）。
scene：給 Codex 生圖的英文畫面描述。
執行：python scripts/stories.py → 寫出 storybook/books/<id>/book.json
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "storybook"

FRIENDS = {
    "id": "friends",
    "title": "臺灣的世界交友大冒險",
    "subtitle": "國際組織與臺灣的國際參與",
    "cover_scene": "Xiao Yu and Captain Taiwan standing on a small green globe-shaped 'global village' with tiny houses of many countries around them, children of many countries waving, hot-air balloons and paper airplanes in a bright sky, joyful adventure mood.",
    "pages": [
        {"segs": [("n", "有一天，小宇來到「地球村」，準備和世界各國交朋友。")],
         "kw": ["地球村"],
         "scene": "Xiao Yu arrives at a cheerful 'global village': a small round planet-like town with houses in many different cultural styles, kids from many countries waving hello to him, he waves back excitedly."},
        {"segs": [("n", "他發現一個叫作「聯合國」的國際組織。原來，1945年（民國34年）第二次世界大戰結束後，許多國家共同成立聯合國，希望防止戰爭再次發生，並促進各國溝通與合作。",
                   "他發現一個叫作聯合國的國際組織。原來，一九四五年，民國三十四年，第二次世界大戰結束後，許多國家共同成立聯合國，希望防止戰爭再次發生，並促進各國溝通與合作。")],
         "kw": ["聯合國", "1945年成立", "防止戰爭・促進合作"],
         "scene": "A big round meeting table in a bright hall where people from many countries (diverse adults in suits and traditional clothes) shake hands and talk peacefully, a white dove flies above, broken old cannons lie unused in the corner; Xiao Yu watches with wide eyes from the doorway. No flags, no text."},
        {"segs": [("n", "但是，1971年（民國60年），我國退出聯合國後，在外交和參與國際活動方面遇到了許多困難。",
                   "但是，一九七一年，民國六十年，我國退出聯合國後，在外交和參與國際活動方面遇到了許多困難。")],
         "kw": ["1971年", "退出聯合國", "外交困難"],
         "scene": "A small boy-sized figure representing Taiwan (Xiao Yu) standing outside a closed big meeting-hall door, looking at a path that is blocked by stacked heavy boxes and a 'closed' barrier rope; gray cloudy sky, quiet slightly sad mood but gentle and child-friendly."},
        {"segs": [("n", "小宇擔心地問："), ("yu", "「難道臺灣就不能和世界做朋友了嗎？」", "難道臺灣就不能和世界做朋友了嗎？")],
         "kw": ["擔心"],
         "scene": "Close-up of Xiao Yu sitting on a bench under a tree in the global village, hugging his knees, worried face, looking up with a question in his eyes; soft evening light."},
        {"segs": [("n", "臺灣隊長笑著說："), ("cap", "「當然可以！跟我來看看吧！」", "當然可以！跟我來看看吧！")],
         "kw": ["臺灣隊長"],
         "scene": "Captain Taiwan appears smiling brightly, one hand on Xiao Yu's shoulder and the other pointing forward to a winding path leading to three exciting destinations in the distance (a stadium, a workshop with tools and a ship, a beach); sunlight breaking through clouds."},
        {"segs": [("n", "第一站：國際運動場。1964年東京奧運時，我國還能拿著中華民國國旗進場。後來受到國際關係的限制，經過協商，我國改用中華奧會會旗，並以「中華台北」的名義參加奧運。",
                   "第一站，國際運動場。一九六四年東京奧運時，我國還能拿著中華民國國旗進場。後來受到國際關係的限制，經過協商，我國改用中華奧會會旗，並以中華台北的名義參加奧運。")],
         "kw": ["第一站：國際運動場", "1964 東京奧運", "中華奧會會旗", "中華台北"],
         "scene": "Split scene in one picture: left side, an old-style 1960s Olympic stadium opening parade with athletes marching in vintage blazers carrying a red flag with a blue canton and a white sun (Republic of China flag, simple and accurate); right side, modern athletes marching carrying a plain white flag with a simple plum-blossom emblem (do not draw Olympic rings). Xiao Yu and Captain Taiwan watch from the stands. No text."},
        {"segs": [("n", "雖然遇到困難，臺灣的運動員依然能在世界舞臺上發光！")],
         "kw": ["運動員發光"],
         "scene": "Taiwanese athletes of several sports (badminton player, weightlifter, archer) standing proudly on a podium, shining spotlight and sparkles, cheering crowd, Xiao Yu and Captain Taiwan clapping happily. No text, no flags."},
        {"segs": [("n", "第二站：國際技術救援隊。小宇發現臺灣有一支厲害的隊伍，叫作「國際合作發展基金會」，簡稱「國合會」。",
                   "第二站，國際技術救援隊。小宇發現臺灣有一支厲害的隊伍，叫作國際合作發展基金會，簡稱國合會。")],
         "kw": ["第二站：國際技術救援隊", "國際合作發展基金會", "國合會"],
         "scene": "A friendly team of Taiwanese experts in matching teal vests (an agronomist with seedlings, a doctor with a stethoscope, an IT engineer with a laptop, a fisheries expert with a net) standing together like a hero team in front of a small airplane; Xiao Yu looks amazed."},
        {"segs": [("n", "他們提供技術協助、人道援助，並推動永續發展，幫助邦交國及友好國家提升農漁業、教育、資訊科技和公共衛生醫療等技術。")],
         "kw": ["技術協助", "人道援助", "永續發展", "農漁業・教育・資訊・醫療"],
         "scene": "A four-panel style collage in one painting: Taiwanese teal-vest experts teaching local farmers in a tropical field, teaching a class with tablets, setting up computers, and a nurse giving a health check to a child; people in tropical Central American / Pacific island / African settings, everyone smiling."},
        {"segs": [("n", "例如，協助其他國家利用再生能源養魚，以及建立數位教育環境，讓當地學生獲得更好的學習機會。")],
         "kw": ["再生能源養魚", "數位教育"],
         "scene": "Left: fish ponds on a tropical island covered by rows of solar panels, a Taiwanese expert and a local fisher holding a net full of fish. Right: a bright island classroom where local children happily use tablets and a projector. No text."},
        {"segs": [("n", "第三站：沒有披風的超級英雄。小宇看見「台灣路竹會」的醫療志工到非洲免費幫居民看病，也看見臺灣志工參與國際環保活動，和各國朋友一起保護海洋。",
                   "第三站，沒有披風的超級英雄。小宇看見台灣路竹會的醫療志工到非洲免費幫居民看病，也看見臺灣志工參與國際環保活動，和各國朋友一起保護海洋。")],
         "kw": ["第三站：沒有披風的超級英雄", "台灣路竹會", "非洲義診", "保護海洋"],
         "scene": "Left: Taiwanese volunteer doctors and nurses in simple vests examining villagers in a sunny African village under a tent, kids lining up smiling. Right: volunteers from many countries picking up plastic trash on a beach together with bags, sea turtles in the waves. Xiao Yu watches in awe. No capes, no text."},
        {"segs": [("n", "小宇驚訝地說："), ("yu", "「原來不必當外交官，普通人也能幫助世界！」", "原來不必當外交官，普通人也能幫助世界！")],
         "kw": ["普通人也能幫助世界"],
         "scene": "Xiao Yu with a surprised, delighted face, mouth open and eyes sparkling, hands raised, imagining small heart-shaped thought bubbles showing a doctor, a beach cleaner, a teacher; Captain Taiwan smiling beside him."},
        {"segs": [("n", "臺灣隊長點點頭："), ("cap", "「沒錯！無論是政府、民間組織或個人，都可以透過經濟合作、運動賽事、教育文化交流、救難合作、醫療及環保活動，讓世界看見臺灣。」",
                   "沒錯！無論是政府、民間組織或個人，都可以透過經濟合作、運動賽事、教育文化交流、救難合作、醫療及環保活動，讓世界看見臺灣。")],
         "kw": ["經濟合作", "運動賽事", "教育文化交流", "救難合作", "醫療・環保"],
         "scene": "Captain Taiwan nodding and gesturing to a circle of six small round vignettes floating around them: a cargo ship (trade), a runner (sports), students exchanging gifts (culture), a rescue team with a search dog in rubble (rescue), a doctor (medical), a tree being planted (environment). Xiao Yu listens closely."},
        {"segs": [("n", "小宇終於明白了：臺灣雖然面臨外交困境，卻從來沒有停止與世界做朋友。我們不只要讓世界看見臺灣，更要善盡世界公民的責任，讓世界變得更美好！")],
         "kw": ["世界公民", "讓世界看見臺灣", "讓世界更美好"],
         "scene": "Xiao Yu and Captain Taiwan holding hands in a big circle with children of many countries around a small green globe, sunrise behind them, flowers blooming, warm hopeful ending scene."},
    ],
    "review": [
        ("聯合國", "1945 年成立，希望防止戰爭、促進各國合作的國際組織"),
        ("退出聯合國", "1971 年我國退出後，外交和國際參與遇到困難"),
        ("中華台北", "我國參加奧運時使用的名義，並改用中華奧會會旗"),
        ("國合會", "國際合作發展基金會，到友邦提供技術協助與人道援助"),
        ("台灣路竹會", "到非洲等地免費看病的民間醫療志工團體"),
    ],
    "think": {
        "q": "小宇發現「普通人也能幫助世界」。如果是你，可以用什麼方式讓世界看見臺灣？",
        "hint": "想一想：運動、文化交流、環保、志工服務……你能做到哪一件？",
    },
}

BIKE = {
    "id": "bike",
    "title": "臺灣腳踏車的世界大冒險",
    "subtitle": "關稅與國際經貿組織",
    "cover_scene": "Xiao Yu proudly riding a shiny futuristic orange bicycle he invented across a world map path, cargo ship and airplane in the background, Captain Taiwan cheering beside him, bright adventurous mood.",
    "pages": [
        {"segs": [("n", "有一天，小宇發明了一款超級厲害的腳踏車，決定把它賣到全世界，成為國際大老闆！")],
         "kw": ["發明腳踏車", "賣到全世界"],
         "scene": "Xiao Yu in a small workshop proudly presenting his invention, a sleek super cool orange bicycle with glowing details, dreaming of a thought bubble showing himself as a boss in a suit with a globe; tools on the wall."},
        {"segs": [("n", "沒想到，才剛開始做生意，就遇到了三大挑戰。")],
         "kw": ["三大挑戰"],
         "scene": "Xiao Yu with his orange bicycle standing at the start of a long road that has three big doorway gates ahead, each gate glowing with a mysterious light; he looks surprised and determined. No numbers, no text."},
        {"segs": [("n", "第一關：神祕的4,000元。小宇在臺灣賣一輛腳踏車，只要20,000元，但是出口到美國，竟然變成24,000元！",
                   "第一關，神祕的四千元。小宇在臺灣賣一輛腳踏車，只要兩萬元，但是出口到美國，竟然變成兩萬四千元！")],
         "kw": ["第一關：神祕的4,000元", "臺灣 20,000元", "美國 24,000元"],
         "labels": [{"text": "20,000元", "x": 27.6, "y": 46.8, "s": 0.62, "r": 8, "bg": 1}, {"text": "24,000元", "x": 89.6, "y": 45.6, "s": 0.82, "r": 7}],
         "scene": "Two shops side by side: left a Taiwanese bike shop with the orange bicycle and a blank price tag, right an American-style bike store with the same orange bicycle and a bigger blank price tag; a cargo ship sails between them; Xiao Yu points in shock. Price tags must be completely blank."},
        {"segs": [("yu", "「奇怪！我的腳踏車又沒有長出翅膀，怎麼突然貴了4,000元？」", "奇怪！我的腳踏車又沒有長出翅膀，怎麼突然貴了四千元？")],
         "kw": ["貴了 4,000元？"],
         "scene": "Funny scene: Xiao Yu scratching his head, imagining his orange bicycle with big white feathery wings flying away, a puzzled expression; question-mark shaped clouds."},
        {"segs": [("n", "原來，美國政府課徵了20%的關稅。", "原來，美國政府課徵了百分之二十的關稅。")],
         "kw": ["關稅 20%"],
         "scene": "At an American port customs office, a friendly AMERICAN customs officer (a woman with brown hair in a plain navy uniform and peaked cap, clearly a different person from Captain Taiwan) stamps a document next to Xiao Yu's orange bicycle in an open shipping crate, while a few gold coins drop into a small tax box on her desk. Xiao Yu watches with his mouth open. Captain Taiwan is NOT in this picture. No text, no numbers, no flags."},
        {"segs": [("n", "所謂的關稅，就是政府為了保護本國產業、增加國家財政收入等目的，對進口貨物徵收的稅金。")],
         "kw": ["關稅", "保護本國產業", "增加財政收入", "進口貨物的稅金"],
         "scene": "Explainer-style picture: imported goods (crates, bicycles) passing through a gate; a shield protecting a small local factory on one side, and coins flowing into a government building's piggy bank on the other side. Clean, simple, no text."},
        {"segs": [("n", "這樣一來，美國的腳踏車廠商比較有競爭優勢，但是美國消費者卻可能要花更多的錢。")],
         "kw": ["本國廠商有優勢", "消費者花更多錢"],
         "scene": "Left: an American bicycle factory owner smiling happily next to his bicycles. Right: an American family customer looking at their wallet with a worried face in a bike store. Balanced two-sided composition. No text."},
        {"segs": [("n", "小宇煩惱地說："), ("yu", "「如果每個國家都收這麼高的關稅，我的腳踏車還賣得出去嗎？」", "如果每個國家都收這麼高的關稅，我的腳踏車還賣得出去嗎？")],
         "kw": ["賣得出去嗎？"],
         "scene": "Xiao Yu sitting on boxes of unsold orange bicycles in a warehouse, chin in hands, worried; through the window a world map with many closed gates around different countries."},
        {"segs": [("n", "第二關：尋找國際貿易幫手。這時候，臺灣隊長出現了，介紹兩個國際經貿組織給小宇認識。",
                   "第二關，尋找國際貿易幫手。這時候，臺灣隊長出現了，介紹兩個國際經貿組織給小宇認識。")],
         "kw": ["第二關：尋找國際貿易幫手", "國際經貿組織"],
         "scene": "Captain Taiwan arrives energetically, opening a large folding map to show two glowing meeting places to Xiao Yu, who perks up with hope."},
        {"segs": [("n", "第一個是亞太經濟合作會議（APEC），主要促進亞洲與太平洋地區的貿易合作。臺灣在民國80年（1991年）加入。",
                   "第一個是亞太經濟合作會議，A P E C，主要促進亞洲與太平洋地區的貿易合作。臺灣在民國八十年，一九九一年加入。")],
         "kw": ["APEC 亞太經濟合作會議", "亞洲・太平洋", "1991年加入"],
         "scene": "A map of the Asia-Pacific region around the Pacific Ocean, with friendly representatives standing on the coasts of Asia, Oceania and the Americas passing goods (fruit boxes, electronics, bicycles) across the ocean along dotted ship routes; Taiwan island highlighted gently. No text."},
        {"segs": [("n", "第二個是世界貿易組織（WTO），主要希望降低關稅、促進商品自由流通與公平競爭。臺灣在民國91年（2002年）成為正式會員。",
                   "第二個是世界貿易組織，W T O，主要希望降低關稅、促進商品自由流通與公平競爭。臺灣在民國九十一年，二零零二年成為正式會員。")],
         "kw": ["WTO 世界貿易組織", "降低關稅", "公平競爭", "2002年成為會員"],
         "scene": "A big round globe-shaped meeting room where representatives of many countries lower a toll gate bar together, goods flow freely along a conveyor around the globe, a balanced scale symbolizes fair competition. No text."},
        {"segs": [("n", "小宇開心地說："), ("yu", "「太好了！有了這些組織，各國就可以一起討論做生意的規則了！」", "太好了！有了這些組織，各國就可以一起討論做生意的規則了！")],
         "kw": ["一起討論貿易規則"],
         "scene": "Xiao Yu jumping happily with his arms up next to his orange bicycle, Captain Taiwan giving a thumbs up; background shows people around a table drawing a rule book together."},
        {"segs": [("n", "第三關：國際貿易的VIP俱樂部。沒想到，小宇又發現，有些國家為了國家安全與經濟利益，組成了自己的區域性經濟貿易組織，就像成立VIP俱樂部一樣。",
                   "第三關，國際貿易的 V I P 俱樂部。沒想到，小宇又發現，有些國家為了國家安全與經濟利益，組成了自己的區域性經濟貿易組織，就像成立 V I P 俱樂部一樣。")],
         "kw": ["第三關：VIP俱樂部", "區域性經濟貿易組織", "國家安全・經濟利益"],
         "scene": "A fancy club building with a velvet rope and golden door; well-dressed adult representatives of several countries (diverse clothing) holding golden membership cards walk inside together; Xiao Yu stands OUTSIDE the velvet rope, peeking curiously, and Captain Taiwan stands outside next to him (Captain Taiwan does NOT hold a card and does NOT go inside). The sign above the door is blank."},
        {"segs": [("n", "會員之間可以享有優惠的貿易條件，提高自己的競爭力。")],
         "kw": ["會員享優惠", "提高競爭力"],
         "scene": "Inside the golden club: adult member representatives of several countries (diverse clothing, none of them Xiao Yu or Captain Taiwan) happily pass boxes of goods to each other along a special shiny golden express conveyor lane decorated with gift ribbons and discount stars, fast and cheerful. Through a big window in the background, tiny Xiao Yu and Captain Taiwan look in from outside. No text."},
        {"segs": [("n", "但是，沒有加入的國家可能被排除在優惠貿易之外，甚至加深國際貿易的衝突與對立。")],
         "kw": ["沒加入被排除", "衝突與對立"],
         "scene": "Outside the club: representatives of non-member countries stand behind the velvet rope with their goods stuck in a long slow line, some arguing; dark clouds over the outside area, contrast with the warm light inside."},
        {"segs": [("n", "其中一個重要的貿易協定，就是跨太平洋夥伴全面進步協定（CPTPP）。",
                   "其中一個重要的貿易協定，就是跨太平洋夥伴全面進步協定，C P T P P。")],
         "kw": ["CPTPP", "跨太平洋夥伴全面進步協定"],
         "scene": "A grand bridge made of linked hands stretching across the Pacific Ocean, connecting countries around the Pacific rim (Asia, Oceania, the Americas), ships and planes traveling along it; a big golden agreement scroll floating above (blank, no text)."},
        {"segs": [("n", "臺灣在民國110年（2021年）提出加入申請。", "臺灣在民國一百一十年，二零二一年提出加入申請。")],
         "kw": ["2021年申請加入"],
         "scene": "Captain Taiwan and Xiao Yu politely handing a big application envelope at the golden club door to a receptionist, hopeful expressions. The envelope has no text."},
        {"segs": [("yu", "「那趕快加入啊！」", "那趕快加入啊！"), ("n", "小宇興奮地說。")],
         "kw": ["趕快加入！"],
         "scene": "Xiao Yu excitedly running toward the golden club door pulling Captain Taiwan's sleeve, big grin, energetic motion lines."},
        {"segs": [("n", "臺灣隊長搖搖頭："), ("cap", "「沒那麼簡單！加入的條件之一，就是必須獲得全體會員國的一致同意，這對臺灣來說是一大挑戰！」",
                   "沒那麼簡單！加入的條件之一，就是必須獲得全體會員國的一致同意，這對臺灣來說是一大挑戰！")],
         "kw": ["全體會員國一致同意", "一大挑戰"],
         "scene": "Captain Taiwan gently shaking his head with a serious kind face; behind the club door, a long row of member representatives each holding up a voting card, most cards green but a couple still undecided gray; Xiao Yu looks thoughtful. No text."},
        {"segs": [("n", "小宇終於明白，原來臺灣積極參與國際經貿組織及區域性經濟貿易協定，就是希望能夠擴大市場、降低關稅、提升競爭力，讓國內經貿與國際接軌！")],
         "kw": ["擴大市場", "降低關稅", "提升競爭力", "與國際接軌"],
         "scene": "Xiao Yu riding his orange bicycle along a bright road that connects Taiwan island to a big world map, cargo ships and planes carrying bicycles to many countries, Captain Taiwan waving; sunrise, hopeful ending."},
    ],
    "review": [
        ("關稅", "商品進口時，政府收取的稅金"),
        ("APEC", "亞太地區的貿易合作夥伴"),
        ("WTO", "討論世界貿易規則、促進公平競爭的組織"),
        ("區域性經濟貿易組織", "會員之間享有貿易優惠的俱樂部"),
        ("CPTPP", "臺灣希望加入的重要區域貿易協定"),
    ],
    "think": {
        "q": "假如你是小宇，一輛腳踏車原本賣20,000元，加上20%的關稅後變成24,000元，但是其他國家的腳踏車因為享有免關稅優惠，只要20,000元。品質完全相同的情況下，消費者會買哪一輛呢？",
        "hint": "這就是臺灣為什麼要積極參與國際經貿組織的重要原因！",
    },
}

BOOKS = [FRIENDS, BIKE]


def build(book):
    out = SITE / "books" / book["id"]
    out.mkdir(parents=True, exist_ok=True)
    pages = []
    for i, p in enumerate(book["pages"], 1):
        segs = [{"who": s[0], "text": s[1], "say": s[2] if len(s) > 2 else s[1]} for s in p["segs"]]
        pages.append({
            "n": i,
            "segs": segs,
            "kw": p["kw"],
            "labels": p.get("labels", []),
            "scene": p["scene"],
            "img": f"img/p{i:02d}.webp",
            "audio": f"audio/p{i:02d}.mp3",
        })
    data = {
        "id": book["id"], "title": book["title"], "subtitle": book["subtitle"],
        "cover": {"img": "img/cover.webp", "scene": book["cover_scene"], "audio": "audio/cover.mp3"},
        "pages": pages,
        "review": [{"term": t, "desc": d} for t, d in book["review"]],
        "think": dict(book["think"]),
    }
    # 保留 build_audio.py 寫進去的時間軸（念的文字沒變才保留，變了就要重配音）
    old_path = out / "book.json"
    if old_path.exists():
        old = json.loads(old_path.read_text(encoding="utf-8"))
        if "times" in old["cover"] and old["title"] == data["title"]:
            data["cover"]["times"] = old["cover"]["times"]
        for op, np_ in zip(old["pages"], data["pages"]):
            if "times" in op and [s["say"] for s in op["segs"]] == [s["say"] for s in np_["segs"]]:
                np_["times"] = op["times"]
        if old.get("review_audio") and old["review"] == data["review"]:
            data["review_audio"] = old["review_audio"]
        if "times" in old["think"] and old["think"]["q"] == data["think"]["q"] and old["think"]["hint"] == data["think"]["hint"]:
            data["think"].update(audio=old["think"]["audio"], times=old["think"]["times"])
    (out / "book.json").write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    print(book["id"], len(pages), "pages")


if __name__ == "__main__":
    for b in BOOKS:
        build(b)
