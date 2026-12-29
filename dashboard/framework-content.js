/* ar15.nq — My Trading Framework: the words. Playbook text, definitions, lecture index and the automation map.
   Every playbook line carries a source tag:
   EST  widely used trading concept          NOTE  written in your own Notion notes (Ursus lectures, LIT Practice)
   MINE your framework brief / adaptation    PROP  proposed wording for this page: keep it, edit it or drop it
   ASK  not defined in your material yet: you decide */
(function () {
  "use strict";
  const N = "https://app.notion.com/p/";
  const NOTES = {
    lit1: ["Ursus Part 1, Accumulation", N + "4328ea2e32438087947af43c13a888ff"],
    lit2: ["Ursus Part 2, Manipulation", N + "4428ea2e3243800185c2f1fe6153b486"],
    d22: ["LIT Practice, Dec 22", N + "43e8ea2e32438003bd05f286506f8a16"],
    d24: ["LIT Practice, Dec 24", N + "4408ea2e32438020b71cfad03c4662bd"],
  };

  const STACK = [
    // key, component, single job, question, never
    ["qt", "Quarterly Theory", "TIME", "When should I be looking?", "Never an entry on its own"],
    ["amt", "AMT and volume profiles", "CONTEXT", "Where is value, and is price accepting or rejecting it?", "Never an entry signal"],
    ["levels", "MNSR, 3:55 PM highs and lows, 9:30 FP, 10:00 FP", "KEY PRICE LEVELS", "Which exact prices matter?", "Never enough without a POI or a reaction"],
    ["structure", "Protected and unprotected structure", "DIRECTION & OBJECTIVES", "What am I leaving, and what am I going to?", "Never assumed: you must say why"],
    ["lit", "LITxAMD", "MARKET NARRATIVE", "Who was induced, and which way is the real move?", "Never forced onto a chart that doesn't show it"],
    ["ob", "Order blocks", "PRIMARY POIs", "Where do I want to do business?", "Never graded by counting confluences"],
    ["ote", "OTE", "TRADE POSITIONING", "Where inside the leg is my entry?", "Never an entry on its own"],
    ["smt", "SMT and SSMT", "STRENGTH & CONFIRMATION", "Do NQ and ES disagree at my level?", "Never an automatic entry"],
    ["rbos", "RBOS", "STRUCTURAL CONFIRMATION", "Has structure really shifted?", "Never moved between models to excuse an entry"],
    ["exec", "Limit and market orders", "EXECUTION", "Do I anticipate, or do I wait?", "Never a quota: about 75% limit, 25% market is an estimate"],
  ];

  const MANTRA = "I WAIT FOR MY LEVELS. I DO NOT CHASE THE MARKET.";
  const PRINCIPLES = ["Patience is an edge.", "Missing a trade is not a mistake.", "A missed opportunity is better than a forced entry.", "I do not chase price.", "I do not force an LITxAMD narrative.", "I do not trade every order block.", "I do not enter simply because price reaches a level.", "I respect protected structure.", "I identify unprotected liquidity objectives.", "I wait for confirmation when using my discretionary market-entry model.", "I never abandon my risk rules.", "I judge my trading by execution quality, not one trade's outcome.", "I accept losing trades when the process was followed correctly.", "I accept no-trade sessions."];
  const STATEMENT = "Today I trade my plan, not my mood. I know when I am looking, which order block I want, what price is leaving and where it is going. If price comes to me, I execute at my size with my stop. If it does not, I have lost nothing. I do not need a trade today, and I do not need every move. One clean decision is a good session, and no trade is a valid decision.";

  // P2–P11 explained. b = [tag, text, noteKey?]
  const BOOK = [
    { k: "qt", t: "Quarterly Theory", job: "TIME", b: [
      ["MINE", "Quarterly Theory answers one question: when should I be looking? It opens and closes the window. It never picks the price."],
      ["MINE", "Your Cycles page already runs the daily, 90-minute, micro and nano quarters on the New York clock. This section reads that clock and changes nothing in it."],
      ["NOTE", "Timing also explains which cycle delivers. Your notes: Q1 Asia is the X, Q2 manipulates, Q3 distributes, which is why the second cycle was the one that ran.", "lit1"],
      ["EST", "SSMT is where time and the NQ/ES comparison meet. Ordinary SMT compares two nearby swings. SSMT compares the high or low of one quarter with the same extreme of the previous quarter, so the clock decides which two swings are compared."],
      ["PROP", "Use: quarter first, SSMT at the quarter change second, price level third. If the window is closed, a perfect level is still a wait."] ] },
    { k: "amt", t: "AMT and volume profiles", job: "CONTEXT", b: [
      ["EST", "POC is the most traded price. VAH and VAL bound the value area, commonly 70% of volume. An HVN is a price that was accepted and tends to slow price. An LVN is a price that was rejected and tends to be crossed quickly."],
      ["EST", "Balance is two-sided trade around value. Imbalance is one-sided trade searching for new value. Acceptance means time and volume build beyond a boundary. Rejection means price returns inside quickly."],
      ["MINE", "Three profiles, always in this order: previous week, overnight, previous RTH. Each one gives a sentence of context, not a signal."],
      ["NOTE", "Your Dec 22 read: price was below previous RTH value and overnight value, went to the previous week's VAL, rejected it, and that rejection supported the long narrative.", "d22"],
      ["PROP", "Use: state where price sits against each profile, whether it is being accepted or rejected, and which edge it is likely to rotate to if the auction fails."] ] },
    { k: "levels", t: "Important levels", job: "KEY PRICE LEVELS", b: [
      ["MINE", "Order of importance: 1. MNSR. 2. 3:55 PM highs and lows (previous session), with the 9:30 FP and 10:00 FP. 3. Key time opens."],
      ["MINE", "A level is used in two ways only: it lines up with an order block you already want, or price has reached it and reacted, which is the market-order model."],
      ["PROP", "Key opens (daily, weekly, monthly, yearly, 8pm, 10pm, midnight, 8:30, 9:30, 10:00) tell you which side of a session's starting price you are on. Buying below and selling above an open that agrees with your narrative is a better location than the reverse. They can carry a limit only when aligned with a POI."],
      ["NOTE", "9:30 FP and 10:00 FP are the first presented fair value gaps of those opens. Your journal uses a close above or below them as a bias read, and the wick and its midpoint (C.E.) as levels.", "d22"],
      ["NOTE", "Stack them. On Dec 22 one order block held the 0.618, an HVN from the previous week, the 10:00 FP gap, a 3:55 high and the 10:00 FP wick, while the 0.705 had nothing. The stack chose the entry.", "d22"],
      ["ASK", "The exact MNSR drawing rules are still yours to settle in Definitions."] ] },
    { k: "lit", t: "LITxAMD", job: "MARKET NARRATIVE", b: [
      ["NOTE", "Accumulation is the invitation for retail to enter. It can be a range or a slow trend that stacks stops at its swings. You don't trade during it.", "lit1"],
      ["NOTE", "Manipulation is the fake move against the target. It takes the resting stops and pulls in late orders, which funds the real move.", "lit2"],
      ["NOTE", "Distribution is the real delivery. If one side was never purged, there was no manipulation, so it isn't a valid AMD on that timeframe: go higher.", "lit1"],
      ["NOTE", "Inducement is a liquidity sweep inside a point of interest. The POI that did the sweeping is the inducement POI, and it is the one you use.", "lit1"],
      ["NOTE", "If manipulation runs into a higher-timeframe POI and price accumulates again, the old accumulation is dead. Use the newest one only.", "lit1"],
      ["NOTE", "It is fractal. A lower-timeframe distribution can be the higher timeframe's manipulation. The best trades have both distributions pointing the same way.", "lit1"],
      ["EST", "Displacement is a fast, one-sided leg that leaves a fair value gap. It is the evidence that the sweep mattered."],
      ["NOTE", "Against the higher-timeframe bias, expect distribution to stop at internal liquidity or the next POI, not to run a new extreme.", "lit1"],
      ["MINE", "Sequence to write down each day: accumulation, who is induced, the sweep, the displacement, the order block left behind, the unprotected target."] ] },
    { k: "structure", t: "Protected and unprotected structure", job: "DIRECTION & OBJECTIVES", star: true, b: [
      ["MINE", "The most important rule in the framework: trade AWAY from protected structure and TOWARDS unprotected structure."],
      ["NOTE", "A protected high or low needs two things. It took out a piece of structure and induced it, and it was created in the manipulation of a valid AMD cycle.", "lit2"],
      ["NOTE", "It becomes your external pivot, usually the high or low of day for intraday trades, or of the week for longer ones. Price should not come back for it.", "lit2"],
      ["NOTE", "An unprotected high or low was made during distribution or outside an AMD cycle. It took no liquidity and tapped no higher-timeframe POI, so it is likely to be swept.", "lit2"],
      ["NOTE", "Internal liquidity is a high or low that has already mitigated a POI. External liquidity is protected structure. When protected structure is finally swept, a new protected extreme is created and the inducement POI on that leg becomes your order block.", "lit2"],
      ["NOTE", "Your own exception (Dec 24): a low formed in lower-timeframe distribution can still be protected when that leg was higher-timeframe manipulation into a POI. Use it only with the reason written down.", "d24"],
      ["NOTE", "Both directions can be valid on the same day, depending on whether price is travelling internal to external or external to internal.", "d24"],
      ["MINE", "If you can't defend the label in a sentence, the answer is NO TRADE."] ] },
    { k: "ob", t: "Order blocks", job: "PRIMARY POIs", star: true, b: [
      ["NOTE", "An order block is the last opposing candle before displacement. The entry is the return to it after inducement."],
      ["NOTE", "In a chain of stacked blocks, use the one that swept liquidity.", "lit1"],
      ["PROP", "High quality: swept liquidity, sits on the right side of protected structure, fits the narrative, has an unprotected objective in front of it and a clear invalidation."],
      ["PROP", "Multiple confluences: a high-quality block that also holds MNSR, 3:55, FP, OTE or profile levels. The confluences refine the price. They don't create the quality."],
      ["PROP", "No clear directional narrative: levels may be stacked on it, but you can't say why price should leave it or where it goes. Not a trade."],
      ["PROP", "Invalidated: price has closed through it, the protected extreme behind it has been taken, or the objective has already been reached. Remove it."] ] },
    { k: "ote", t: "OTE", job: "TRADE POSITIONING", b: [
      ["NOTE", "Your zone is 0.62 to 0.79 of the leg, with 0.705 in the middle."],
      ["PROP", "It answers where inside the leg, after the order block and the narrative have answered whether. Two order blocks in one leg: prefer the one that holds OTE and levels together."],
      ["MINE", "Record what it aligned with: order block, MNSR, 3:55, FP, SMT, protected structure."] ] },
    { k: "smt", t: "SMT and SSMT", job: "STRENGTH & CONFIRMATION", b: [
      ["EST", "Bullish SMT: at the lows, one of NQ and ES makes a lower low and the other doesn't. Bearish SMT: at the highs, one makes a higher high and the other doesn't."],
      ["EST", "SSMT is the same divergence measured between consecutive quarters: one index takes the previous quarter's extreme and the other fails to."],
      ["EST", "Compare matching swings: same session, same timeframe, same side. A divergence between two unrelated swings means nothing."],
      ["PROP", "Read it with the sweep. The index that swept did the inducing. The one that held is the stronger at lows and the weaker at highs."],
      ["PROP", "Higher-timeframe SMT supports the day's direction. Lower-timeframe SMT supports the entry. When they disagree, the higher one owns the bias."],
      ["MINE", "It earns its place at an order block or primary level, and when it supports the protected extreme you are leaning on. Elsewhere it is a note, not a reason."] ] },
    { k: "rbos", t: "RBOS", job: "STRUCTURAL CONFIRMATION", b: [
      ["EST", "Every BOS family rule shares a base: price closes beyond a swing that mattered. A wick through is a sweep, not a break."],
      ["ASK", "What makes it an RBOS and not an ordinary BOS isn't written in your notes. A public LIT checklist calls it a relevant break of structure and pairs it with the mitigation that follows. Ursus' Dec 15 model video has a chapter auto-captioned “Confirming with AR boss”. Watch it, then write your rule in Definitions."],
      ["PROP", "Relation to the rest: the sweep creates the protected extreme, the RBOS shows control has changed, and the order block on that leg is where you do business."],
      ["PROP", "Weak or invalid: a wick with no close, a break of a minor swing inside the range, a break with no sweep before it, a break that is immediately reclaimed, or one that points into protected structure."],
      ["PROP", "Model A, before the order: RBOS is read in the structure that built the order block. It is part of qualifying the block. You don't wait for a new one after price touches."],
      ["PROP", "Model A, after the fill: a fresh RBOS helps you manage the trade. Its absence is information, not a reason to break the plan."],
      ["MINE", "Model B, before the entry: RBOS is required after the reaction. No RBOS, no market order."],
      ["PROP", "If you placed a limit and then decide to wait for confirmation, cancel the limit and record it as Model B. Never mix the two in one trade."] ] },
  ];

  const MODEL_A = { name: "Model A · Limit", tag: "Anticipate", sub: "The block is qualified before price arrives. The order waits so I don't have to chase.", steps: ["Quarterly Theory timing", "AMT and volume profile context", "MNSR levels", "3:55 PM highs and lows", "9:30 FP and 10:00 FP", "LITxAMD narrative", "Protected and unprotected structure", "Liquidity objective", "Meaningful higher-timeframe order block", "OTE", "SMT or SSMT where relevant", "RBOS in the structure that built the block", "Limit order at the qualified POI"] };
  const MODEL_B = { name: "Model B · Discretionary market", tag: "Observe", sub: "The level comes first. Price arrives, I watch what it does, and I act on what happened.", steps: ["Establish the narrative", "Identify the level: MNSR first, then 3:55 PM, 9:30 FP, 10:00 FP, qualified order blocks", "Let price reach the level", "Observe the reaction", "Look for SMT or SSMT", "Look for RBOS", "Evaluate everything together", "Check invalidation and R:R", "Market order"] };

  const CHECK_A = [["ob", "Qualified order block"], ["narr", "Clear LITxAMD narrative"], ["obj", "Appropriate liquidity objective"], ["lvl", "Level confluence checked"], ["smt", "SMT / SSMT evaluated"], ["rbos", "RBOS evaluated in structural context"], ["risk", "Risk parameters satisfied"]];
  const CHECK_B = [["reach", "Level reached"], ["react", "Reaction observed, not assumed"], ["smt", "SMT / SSMT evaluated"], ["rbos", "RBOS established"], ["narr", "Narrative intact"], ["risk", "Risk parameters satisfied"]];

  const STAGES = [
    { k: "time", n: "TIME", q: "When am I looking?", go: "plan", items: [["qt", "Review the Quarterly Theory cycles"], ["win", "Identify today's trading windows"], ["when", "Decide when I look for entries, and when I stop"], ["ssmt", "Check for SSMT / SMT at the quarter changes"]] },
    { k: "context", n: "CONTEXT", q: "Where is value?", go: "plan", items: [["pw", "Previous week volume profile"], ["on", "Overnight volume profile"], ["rth", "Previous RTH volume profile"], ["acc", "Decide: acceptance or rejection"], ["mark", "Mark the volume references that matter"]] },
    { k: "levels", n: "LEVELS", q: "Which prices matter?", go: "plan", items: [["mnsr", "Mark MNSR levels"], ["355", "Check 3:55 PM high and low"], ["fp930", "Check 9:30 FP: FVG and wick"], ["fp10", "Check 10:00 FP: FVG and wick"]] },
    { k: "structure", n: "STRUCTURE", q: "What am I leaving, and going to?", go: "plan", items: [["prot", "Mark protected highs and lows, with the reason"], ["unprot", "Mark unprotected highs and lows, with the reason"], ["obj", "Name the liquidity objective"], ["bull", "Write the bullish scenario"], ["bear", "Write the bearish scenario"], ["dir", "Confirm direction: away from protected, towards unprotected"]] },
    { k: "pois", n: "POINTS OF INTEREST", q: "Where do I do business?", go: "blocks", items: [["ob", "Identify higher-timeframe order blocks"], ["edge", "Mark exact boundaries"], ["ote", "Check OTE"], ["mnsr", "Check MNSR"], ["355", "Check 3:55 PM"], ["fp", "Check 9:30 and 10:00 FP"], ["smt", "Check SMT / SSMT"], ["rbos", "Check RBOS"], ["inv", "Define invalidation"]] },
  ];
  const FINAL = [["setup", "Is this my setup?"], ["loc", "Is price at my intended location?"], ["time", "Is the timing appropriate?"], ["ob", "Is the order block meaningful?"], ["lvl", "Are my important levels aligned?"], ["narr", "Is the narrative clear?"], ["struct", "Away from protected, towards unprotected?"], ["obj", "Is the objective realistic?"], ["inv", "Is my invalidation defensible?"], ["pat", "Am I being patient?"]];

  // key, label, core gate? (models), note
  const CRITERIA = [
    ["time", "Quarterly Theory timing", "s"], ["amt", "AMT context", "s"], ["vp", "Volume profile references", "s"], ["lvl", "Important price levels", "lvl"],
    ["narr", "Coherent LITxAMD narrative", "g"], ["struct", "Protected and unprotected structure identified", "g"], ["toward", "Objective is unprotected liquidity", "g"], ["away", "Moves away from protected structure", "g"],
    ["ob", "Meaningful higher-timeframe order block", "ob"], ["ote", "OTE alignment", "s"], ["smt", "SMT / SSMT (N/A if not relevant)", "s"], ["rbos", "RBOS, at the right time for the model", "rbos"],
    ["inv", "Clear invalidation", "r"], ["rr", "Attractive, realistic R:R", "q"],
  ];
  const TIERS = [
    ["A+", "win", "Every gate is a yes, the block is meaningful, R:R is realistic and at most two supporting items are missing."],
    ["Acceptable", "info", "Every gate is a yes, but more than two supporting items are missing. Tradeable, not special."],
    ["Low quality", "warn", "Direction is defensible, but the order block, the levels or the R:R is weak. Record it and pass."],
    ["Invalid", "loss", "No clear invalidation, or a market order without RBOS. It can't be managed, so it can't be taken."],
    ["No trade", "loss", "Narrative, structure, away or towards isn't a clear yes. Nothing else matters after that."],
  ];

  const REVIEW = [
    ["time", "Did I respect Quarterly Theory timing?", 1], ["vp", "Was my volume profile context correct?", 0], ["lvl", "Were MNSR and the important levels identified correctly?", 0], ["ob", "Did I identify the relevant order blocks?", 0], ["ote", "Was OTE appropriately aligned?", 0],
    ["narr", "Was the LITxAMD narrative valid?", 0], ["struct", "Were protected and unprotected structure identified correctly?", 0], ["obj", "Was the liquidity objective reasonable?", 0], ["model", "Did I use the correct execution model?", 1], ["rbos", "Did I wait for RBOS where required?", 1],
    ["smt", "Was SMT / SSMT relevant?", 0], ["risk", "Did I follow my risk rules?", 1], ["chase", "Did I chase price?", -1], ["force", "Did I force a trade?", -1],
  ];

  const DEFS = [
    { k: "mnsr", t: "MNSR", must: 1, q: "How exactly do I draw it?",
      found: "Not defined in your notes. On Dec 24 you wrote “MNSR level (not too sure on this part, still need to learn)”. Ursus published “The Only MSNR Guide You Will Ever Need” on Dec 16. MSNR is Malaysian Support and Resistance: levels taken from candle closes and opens on a line chart instead of wicks.",
      sug: "MSNR (Malaysian Support and Resistance), the version Ursus teaches. Levels come from candle closes and opens, not wicks.", prompts: "Which timeframe? Line chart closes only? When is a level fresh, and when is it used up?",
      src: [["Ursus, MSNR guide (15:28)", "https://www.youtube.com/watch?v=J_C0hpjtOJQ"], ["LuxAlgo, Malaysian SnR", "https://www.luxalgo.com/library/concept/malaysian-snr/"], ["Atlas of Markets, What is MSNR", "https://atlasofmarkets.com/en/what-is-msnr"]] },
    { k: "rbos", t: "RBOS", must: 1, q: "What makes a break an RBOS?",
      found: "Not defined in your notes. A public LIT checklist lists “Relevant Break of Structure (BOS)” followed by “Mitigation after RBoS”. Ursus' Dec 15 model video has a chapter captioned “Confirming with AR boss” at 8:47, right after order block selection.",
      sug: "Relevant break of structure: after liquidity is swept, price closes beyond the swing that mattered, in the direction of my narrative.", prompts: "Which swing counts? Body close or wick? Which timeframe? Does it need displacement? What cancels it?",
      src: [["Ursus, My Exact LIT AMD Model, 8:47", "https://www.youtube.com/watch?v=HLzkNybbS54&t=527s"], ["LIT Confirmations checklist", "https://www.tradingview.com/script/whsmlREo-LIT-Confirmations/"]] },
    { k: "p355", t: "3:55 highs and lows", must: 1, q: "3:55 AM or 3:55 PM New York time?", choice: ["3:55 AM ET", "3:55 PM ET, previous session"],
      preset: { choice: "3:55 PM ET, previous session", txt: "High and low of the 5-minute candle from 3:55 PM to 4:00 PM New York time, previous session.", ok: true },
      found: "You confirmed PM on December 29, 2026. It matches your Notion notes (“3:55pm ET 5m candle high and low (previous session)”) and the TradingView indicator, which marks 15:55 to 16:00 ET.", sug: "", prompts: "Which candle, and which timeframe? Your notes use the 5-minute candle.", src: [] },
    { k: "fpfvg", t: "9:30 FP and 10:00 FP (FVG)", must: 0, q: "Which gap counts?",
      found: "Your notes call it the first presented 9:30 FVG, and use a close above or below the 9:30 FP and 10:00 FP on ES and NQ for bias. The indicator doesn't draw these two yet.", sug: "The first fair value gap presented after 9:30 ET, and after 10:00 ET.", prompts: "Which timeframe? Does it stay valid for the whole session?", src: [["CandelaCharts, 1st presented FVG", "https://in.tradingview.com/script/0bWY1jNF-CandelaCharts-1st-Presented-FVG"]] },
    { k: "fpwick", t: "9:30 FP and 10:00 FP (wick)", must: 1, q: "Which candle's wick?",
      found: "Used in your Dec 22 practice (“10am wick C.E.”, “9:30 FP wick”) as levels. Which candle and timeframe it comes from isn't written down.", sug: "", prompts: "Which candle, which timeframe, and do I use the full wick or its midpoint (C.E.)?", src: [[NOTES.d22[0], NOTES.d22[1]]] },
    { k: "protected", t: "Protected high / low", must: 0, q: "When may I call it protected?", found: "Ursus Part 2, in your notes: it took out structure and induced a high or low, and it was created in the manipulation of a valid AMD cycle.", sug: "It took out structure and induced a high or low, AND it was formed in the manipulation of a valid AMD cycle. My exception: a higher-timeframe manipulation leg into a POI, with the reason written.", prompts: "", src: [[NOTES.lit2[0], NOTES.lit2[1]], [NOTES.d24[0], NOTES.d24[1]], ["Ursus, Protected Structure Guide", "https://www.youtube.com/watch?v=Q2vuytnohL4"]] },
    { k: "unprotected", t: "Unprotected high / low", must: 0, q: "When is it a target?", found: "Ursus Part 2, in your notes: formed outside an AMD cycle or during distribution, took no liquidity, tapped no higher-timeframe POI.", sug: "Formed in distribution or outside an AMD cycle, took no liquidity and tapped no higher-timeframe POI, so I expect it to be swept.", prompts: "", src: [[NOTES.lit2[0], NOTES.lit2[1]]] },
    { k: "ob", t: "Order block", must: 0, q: "Which candle, which boundaries?", found: "Your notes: the last opposing candle before displacement, entered on the retest after inducement. In a chain, the one that swept.", sug: "The last opposing candle before displacement. I use the one that swept liquidity, and I enter on the return after inducement.", prompts: "Body only, or the full candle with wicks? Which timeframes count as higher timeframe?", src: [[NOTES.lit1[0], NOTES.lit1[1]]] },
  ];

  // title, id, seconds, date, chapters (public chapter list; auto-generated by YouTube), why it matters here
  const LECTURES = [
    ["Ursus", "The Only MSNR Guide You Will Ever Need", "J_C0hpjtOJQ", "15:28", "2026-12-16", ["0:00 Introduction to MSNR", "3:00 Defining MSNR structure", "5:45 Bullish trading examples", "9:43 Bearish examples and tips"], "Settles your MNSR definition.", 1],
    ["Ursus", "My Exact LIT AMD Model", "HLzkNybbS54", "17:49", "2026-12-15", ["0:00 Introduction to AMD model", "1:08 The AMD cycle mechanics", "3:10 Structure and inducement", "6:44 Order block selection", "8:47 Confirming with AR boss", "12:54 Framework summary and targets", "14:12 Real-world trade example"], "The RBOS chapter starts at 8:47.", 1],
    ["Ursus", "Complete Protected Structure Guide LIT AMD", "Q2vuytnohL4", "9:27", "", [], "Your most important rule, from the source.", 1],
    ["Ursus", "How To Trade LIT AMD In 2026! (Part 3)", "SYf_OlnfBS4", "27:58", "", [], "Distribution, POIs and entries. Your Part 3 notes are still empty.", 1],
    ["Ursus", "How To Trade LIT AMD In 2026! (Part 2)", "PO87ofbZaR4", "15:29", "2026-09-30", [], "Manipulation, inducement, protected and unprotected structure. Your notes cover it."],
    ["Ursus", "How To Start Trading LIT AMD In 2026! (The Right Way)", "ouiFn91Et8E", "17:27", "2026-09-25", ["0:00 Introduction and course goals", "4:28 Defining accumulation", "5:45 Retail traps and liquidity", "9:31 Validating market cycles", "12:38 Chart analysis and examples"], "Part 1. Your notes cover it."],
    ["Ursus", "Every LIT AMD Concept Explained", "A4Mb8PYV9JI", "14:59", "2026-11-12", ["0:32 Inducements and POIs", "3:05 Smart money traps and SMTs", "4:12 Breaker structures and AMD", "5:56 Protected structure", "6:45 Order block chains", "8:07 Comprehensive chart review"], "Fast vocabulary check."],
    ["Ursus", "Why Your Trading Bias Is Wrong", "pC3ly2stqHY", "8:54", "2026-10-13", ["0:27 Defining protected structure", "2:06 HTF cycles and market bias", "5:56 Trading with market narrative"], "Protected structure to bias."],
    ["Ursus", "My Exact LIT AMD Entry Model", "JWB0J4f78_k", "8:47", "2026-10-27", ["1:02 Market narrative and bias", "1:47 Identifying liquidity", "2:21 Entry confluences and POIs", "3:42 Trade execution process", "6:59 Target setting and conclusion"], "Compare with your Model A."],
    ["Ursus", "The only Top Down Analysis Guide You Need", "2yJQfKGSvr0", "7:56", "2026-10-28", ["0:45 The 30-minute time frame", "4:07 The 5-minute time frame", "5:46 Refining POIs with line charts"], "Refining POIs with line charts sits close to MSNR."],
    ["Ursus", "Liquidity Inducement Theory AMD Masterclass", "TB85ADSD4ZQ", "31:35", "", [], "The long version."],
    ["NQSimon", "Stop getting stopped out (Protected lows/highs)", "KfoChW1mHPI", "7:06", "", [], "A second view on protected structure.", 1],
    ["NQSimon", "The FULL Advanced AMD Masterclass (Full Model)", "MAYMvyvCKL4", "20:55", "2026-12-13", ["1:01 Understanding accumulation", "2:41 Understanding manipulation", "4:36 Understanding distribution", "7:02 AMD chart walk-through", "9:28 Order blocks and structure", "12:34 Protected highs and lows", "14:28 Entry triggers", "15:57 Advanced chart examples"], "His whole model in one place.", 1],
    ["NQSimon", "How to catch High and Low of the day (Model breakdown)", "wBjLpWQ5tpM", "15:04", "2026-12-23", ["0:45 Key trading concepts", "2:46 Protected structure", "3:51 Analyzing weekly trades", "8:25 Multi-asset market analysis", "10:31 Identifying liquidity draws", "11:44 Refined entry strategies"], "Protected structure and draws on liquidity."],
    ["NQSimon", "The entry strategy that made me $14,800 in one day (Advanced AMD)", "TLQsgOuuSfc", "14:44", "2026-10-09", ["1:24 Core trading strategy", "5:21 Rules for breaker structures", "6:28 First trade breakdown", "9:22 Inducements and live trade"], "Breaker rules and inducement."],
    ["NQSimon", "how I made $23,250 trading 10am key open (KEY OPENS)", "ufMT2ebGms8", "5:37", "2026-05-18", ["1:00 Establishing market bias", "1:37 Seeking confirmation", "2:39 Analyzing price action", "3:28 Trade execution details"], "The 10:00 open as a level."],
    ["kev.futures", "How to view the correct Order Blocks & FVGs for mitigation (PD Array Guide)", "U1PSuxjkqJw", "22:06", "2026-06-04", ["0:00 Understanding order blocks", "3:16 Advanced order block logic", "9:56 Fair value gap analysis", "17:08 Practical market application"], "Which order block to trust.", 1],
    ["kev.futures", "Master Rejection Entries with LIT (Beginner to Advanced)", "msc1DZEiDCI", "29:39", "2026-06-09", ["0:00 Understanding candle anatomy", "5:31 Predicting candle movement", "8:46 Rejection entry model", "13:27 Trade setup examples", "19:28 Refining entry execution"], "Reading the reaction for Model B.", 1],
    ["kev.futures", "LIT, The Higher Timeframe", "ASJysW8dRDI", "39:04", "", [], "Higher-timeframe narrative."],
    ["kev.futures", "LIT Education: Basics, Rejection, and Price Action Mastery", "mjcSEjACsL0", "1:57:45", "2026-06-04", [], "The full course."],
  ].map((x) => ({ who: x[0], t: x[1], id: x[2], len: x[3], date: x[4], ch: x[5], why: x[6], first: !!x[7] }));

  // search aliases: auto-captions misspell the vocabulary
  const TERMS = { "MNSR / MSNR": "m[sn]{2}r|malaysian|m s n r|m n s r|line chart", RBOS: "r[- ]?bos|ar[- ]?boss?|our boss|r b o s|break of structure", Protected: "(?<!un)(?<!un-)protected", Unprotected: "un-?protected", Inducement: "induc\\w*|idm", "Order block": "order ?blocks?|\\bobs?\\b", Manipulation: "manipulat\\w*", "SMT / SSMT": "ss?mt\\b|divergen\\w*|smart money trap", OTE: "\\bote\\b|optimal trade|0?\\.?(618|62|705|786|79)\\b", Entry: "entry|entries|limit order|market order" };

  // class: M measurable, D discretionary, X external data, H hard to automate, ? needs a precise definition
  const AUTO = [
    ["Quarter and trading window", "M", "New York clock. Already live on Cycles.", "None", "TIME"],
    ["Key time opens (10 of them)", "M", "NQ and ES prices at fixed times.", "Intraday price feed", "LEVELS"],
    ["3:55 PM high and low", "M", "High and low of the 15:55 to 16:00 ET 5-minute candle, previous session.", "Price feed", "LEVELS"],
    ["9:30 FP and 10:00 FP gaps", "M", "First three-candle gap after the open.", "1-minute feed, plus your timeframe", "LEVELS"],
    ["9:30 FP and 10:00 FP wicks", "?", "Measurable once the candle is named.", "Your definition", "LEVELS"],
    ["MNSR levels", "?", "Close and open levels can be coded once drawing and freshness rules are fixed.", "Your definition", "LEVELS"],
    ["Previous week, overnight and RTH profiles", "X", "POC, VAH, VAL are pure arithmetic on volume by price.", "Volume-at-price data for futures", "CONTEXT"],
    ["Acceptance or rejection of value", "D", "Can be approximated by time or closes beyond the edge.", "A rule for how long counts", "CONTEXT"],
    ["Accumulation and manipulation", "H", "Ranges and sweeps can be coded. Whether retail was really invited is judgement.", "Your labelled examples", "NARRATIVE"],
    ["Protected / unprotected label", "H", "The two conditions from your notes can be tested once an AMD cycle can be recognised.", "Labelled examples from this section", "STRUCTURE"],
    ["Away from protected, towards unprotected", "M", "Simple price order once the two prices are labelled. This page already checks it.", "Your labels", "STRUCTURE"],
    ["Higher-timeframe order block", "M?", "Last opposing candle before displacement, with a sweep.", "Displacement size, boundaries, timeframes", "POI"],
    ["Order block quality", "D", "Depends on narrative and objective.", "Labelled examples", "POI"],
    ["OTE alignment", "M", "Fibonacci of a leg. This page already computes it.", "Your choice of leg", "POSITION"],
    ["NQ / ES SMT", "M", "Compare two swings on two symbols. This page already computes it from your prices.", "Synchronised NQ and ES feed", "CONFIRM"],
    ["SSMT", "M", "Compare the extremes of consecutive quarters.", "Synchronised feed and the quarter clock", "CONFIRM"],
    ["RBOS", "?", "A close beyond a named swing is easy to test.", "Which swing, which close, which timeframe", "CONFIRM"],
    ["Reaction at a level (Model B)", "D", "Rejection speed and closes can be proxied.", "Labelled examples", "EXECUTION"],
    ["R:R, size and daily limits", "M", "Arithmetic. Already live in Risk and Setups.", "None", "RISK"],
    ["Paper trade logging and analytics", "M", "Already live. Every setup is stored as structured data.", "None", "RECORD"],
    ["News blackout", "M", "Red folder calendar. Already live on Economics.", "None", "RISK"],
  ];
  const AUTO_CLASS = { M: ["Measurable", "win"], D: ["Discretionary", "acc"], X: ["External data", "info"], H: ["Hard to automate", "warn"], "?": ["Needs definition", "loss"], "M?": ["Measurable after one answer", "warn"] };

  window.TJ_FW = { NOTES, STACK, MANTRA, PRINCIPLES, STATEMENT, BOOK, MODEL_A, MODEL_B, CHECK_A, CHECK_B, STAGES, FINAL, CRITERIA, TIERS, REVIEW, DEFS, LECTURES, TERMS, AUTO, AUTO_CLASS };
})();
