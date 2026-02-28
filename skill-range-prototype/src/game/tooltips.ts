// ============================================================
// tooltips.ts — All tooltip content for ~40 game concepts
// Layer 2: one-liner (max 15 words)
// Layer 3: deep dive (3-4 sentences)
// Context trigger: fires once when condition met
// Pure data. Zero React. Zero DOM.
// ============================================================

import type { TooltipContent } from './types';

export const TOOLTIP_CONTENT: Record<string, TooltipContent> = {
  // === Core Concepts ===
  cash: {
    id: 'cash',
    layer2: 'Your spending money. Earned from sales, spent on everything.',
    layer3: 'Cash is king. Every building, upgrade, and salary comes out of this. Revenue minus costs equals cash flow. If it hits zero, production stops and staff quits. Keep a buffer — running dry in a growth phase is how startups die.',
  },
  strategyBlocks: {
    id: 'strategyBlocks',
    layer2: 'Premium currency earned from milestones. Persists across prestiges.',
    layer3: 'Strategy Blocks (SB) are the only thing that survives a prestige reset. Earn them by hitting market share milestones, revenue targets, and R&D breakthroughs. Spend them to unlock higher product tiers and premium zones. Hoarding vs. spending is a real tradeoff.',
    contextTrigger: {
      condition: 'strategyBlocks >= 3 && totalPrestiges === 0',
      message: 'You\'ve earned 3 SB. These survive prestige — save them for your next tier.',
    },
  },
  marketShare: {
    id: 'marketShare',
    layer2: 'Your slice of total customer demand. Competitors take the rest.',
    layer3: 'Market share is calculated using a multinomial logit model — the same math Wharton uses in marketing simulations. Your price, product quality (KBFs), and awareness all feed into a utility score. Customers compare you against every competitor. Improve your weakest KBF or cut price to move the needle.',
    contextTrigger: {
      condition: 'marketShare < 0.15 && tick > 60',
      message: 'Your market share is below 15%. Competitors are eating your lunch — check your price and KBFs.',
    },
  },
  awareness: {
    id: 'awareness',
    layer2: 'How many people know your product exists. Decays without marketing.',
    layer3: 'Marketing builds awareness; silence kills it. Even with a perfect product, zero awareness means zero sales. It decays by 0.5% per tick without active marketing. Coca-Cola spends $4B/year on ads despite being the most recognized brand on Earth. Awareness times market share equals actual demand.',
    contextTrigger: {
      condition: 'awareness < 20 && marketShare > 0.15',
      message: 'Good product but nobody knows about it. Your awareness is only {awareness}%.',
    },
  },

  // === Product ===
  price: {
    id: 'price',
    layer2: 'Higher price = more per sale, fewer buyers. Find the sweet spot.',
    layer3: 'Price is the most direct lever you have. Raise it and each sale earns more, but fewer customers buy. Lower it and volume jumps, but margins shrink. Budget customers care a lot about price. Premium customers barely notice. Watch your market share as you adjust.',
  },
  kbf_comfort: {
    id: 'kbf_comfort',
    layer2: 'How comfortable your product is. Budget and mainstream buyers care most.',
    layer3: 'Comfort is one of five Key Buying Factors. Budget buyers weight it heavily alongside price. Improving comfort costs more at higher levels — the jump from 40 to 50 costs way more than 20 to 30. Focus on the KBFs your target segment actually cares about.',
  },
  kbf_quality: {
    id: 'kbf_quality',
    layer2: 'Build quality and reliability. Premium buyers pay for this.',
    layer3: 'Quality is what premium buyers obsess over. A quality score of 50+ puts you in luxury territory. But quality improvements get exponentially expensive — this is where the IPO wall starts to bite in later tiers. The premium segment has a 0.06 weight on quality, triple most other KBFs.',
  },
  kbf_innovation: {
    id: 'kbf_innovation',
    layer2: 'Cutting-edge tech and features. Early adopters love it.',
    layer3: 'Innovation appeals strongest to the Adopters segment (15% of market, 0.07 weight). It\'s the highest single-segment weight in the game. If you want to dominate that niche, push innovation hard. But don\'t neglect broader appeal — Adopters are only 15% of buyers.',
  },
  kbf_design: {
    id: 'kbf_design',
    layer2: 'Aesthetics and user experience. Premium buyers notice.',
    layer3: 'Design is the second most important factor for Premium buyers (0.05 weight). It pairs well with quality for a luxury positioning strategy. Unlike innovation, design matters to almost every segment at least a little. A solid 40+ in design gives broad appeal.',
  },
  kbf_sustainability: {
    id: 'kbf_sustainability',
    layer2: 'Environmental impact. The Green segment cares a lot.',
    layer3: 'Sustainability has the most extreme weighting: the Green segment gives it 0.08 (highest single weight in the game), while Budget gives it 0.01. Invest here if you want to own the Green niche. Ignore it if you\'re chasing mainstream. There\'s no middle ground.',
  },
  costToProduce: {
    id: 'costToProduce',
    layer2: 'How much each unit costs to make. Affordability improvements reduce this.',
    layer3: 'Cost to produce is your base cost times the tier multiplier, reduced by affordability improvements. In Tier 0 it\'s around $10/unit. In Tier 4 (EVs) it\'s $5,000+. Your margin is price minus cost — if cost exceeds price, you lose money on every sale.',
  },

  // === Production ===
  factory: {
    id: 'factory',
    layer2: 'Turns raw materials into finished goods. Upgrade for more output.',
    layer3: 'Your factory converts raw materials into finished products each tick. Output = active lines x capacity per tick. Upgrading the factory tier increases capacity but costs escalate fast. At tier 4+ you\'re spending six figures per upgrade — that\'s IPO money.',
    contextTrigger: {
      condition: 'factory.activeLines === factory.productionLines && warehouse.rawMaterials > 0',
      message: 'Factory running at max capacity. Upgrade to produce more.',
    },
  },
  warehouse: {
    id: 'warehouse',
    layer2: 'Stores raw materials and finished goods. Upgrade for more space.',
    layer3: 'Raw materials and finished goods share the same warehouse. If raw materials fill it, you can\'t buy more inputs. If finished goods fill it, production stops. The balance matters. Upgrade when you\'re constantly bumping against capacity.',
    contextTrigger: {
      condition: 'warehouse.rawMaterials + warehouse.finishedGoods > warehouse.totalCapacity * 0.9',
      message: 'Warehouse is 90% full. You\'ll bottleneck soon — consider upgrading.',
    },
  },
  rawMaterials: {
    id: 'rawMaterials',
    layer2: 'Input materials your factory needs. Buy them with cash.',
    layer3: 'No raw materials, no production. Buy in bulk when cash allows, but don\'t overfill the warehouse — you need room for finished goods too. Cost scales with tier: $10/unit in Tier 0, $5,000/unit in Tier 4.',
  },
  finishedGoods: {
    id: 'finishedGoods',
    layer2: 'Products ready to sell. Generated by your factory each tick.',
    layer3: 'Finished goods sit in the warehouse until sold. Sales happen automatically based on demand (market share x awareness x market size). If demand exceeds stock, you miss sales. If stock piles up, your warehouse fills and production stops.',
  },
  logistics: {
    id: 'logistics',
    layer2: 'Trucks and loaders that move goods. Limits how much you can ship.',
    layer3: 'Logistics caps your maximum sales per tick. Shipment capacity = fleet size x truck tier capacity. Even if demand is high, you can\'t sell more than you can ship. Upgrade loaders to speed up warehouse operations and trucks to increase delivery volume.',
  },

  // === Marketing ===
  wordOfMouth: {
    id: 'wordOfMouth',
    layer2: 'Free but slow. Your first marketing channel.',
    layer3: 'Word of mouth generates 0.1 awareness per tick — free but glacial. It\'s all you have at the start. Good enough to get your first sales, but you\'ll need paid channels to grow. Think of it as your baseline.',
  },
  socialMedia: {
    id: 'socialMedia',
    layer2: 'Free channel. Grows with followers and engagement.',
    layer3: 'Social media is free but depends on engagement. Hire a Social Media Manager to auto-post and boost efficiency. Followers grow slowly — this is a long-term play. Cost-effective for early game, but paid channels outperform it at scale.',
  },
  brandEquity: {
    id: 'brandEquity',
    layer2: 'Long-term brand strength. Slow to build, slow to decay.',
    layer3: 'Brand equity is a 0-100 score that builds through consistent marketing and quality products. Unlike awareness (which decays fast), brand equity is sticky. It boosts your PE multiple for IPO, improves marketing efficiency, and gives a small market share bonus. Worth investing in for the long game.',
  },

  // === R&D ===
  rdProject: {
    id: 'rdProject',
    layer2: 'Improve one KBF over time. Progress fills each tick.',
    layer3: 'R&D projects slowly improve a chosen Key Buying Factor. Each point costs more than the last (exponential curve). Speed depends on R&D tier and staff. At higher levels, each KBF point is a meaningful competitive advantage. There\'s also a 5% chance per tick of earning 1-3 Strategy Blocks from breakthroughs.',
    contextTrigger: {
      condition: 'rdProjects.every(p => !p.active) && playerLevel >= 4',
      message: 'No R&D projects running. Your competitors are improving — are you?',
    },
  },

  // === Finance ===
  creditLine: {
    id: 'creditLine',
    layer2: 'Borrow up to $5,000 anytime. Higher interest, no term.',
    layer3: 'A revolving credit line — borrow and repay whenever you want. Interest is 0.03% per tick on the outstanding balance. Useful for bridging cash gaps during expansion. Don\'t let it sit unpaid — the interest compounds.',
    contextTrigger: {
      condition: 'cash < 200 && playerLevel >= 6',
      message: 'Running low on cash. A credit line could bridge the gap.',
    },
  },
  investments: {
    id: 'investments',
    layer2: 'Park excess cash for returns. Longer lockup = higher yield.',
    layer3: 'Investments turn idle cash into passive income. CDs lock your money for a fixed period but guarantee returns. Stocks are liquid but volatile. Real estate has the best returns but the longest lockup. Don\'t invest money you\'ll need for upgrades.',
  },
  ipo: {
    id: 'ipo',
    layer2: 'Sell shares of your company to raise massive capital. One-time event.',
    layer3: 'An Initial Public Offering lets you sell ownership shares to raise capital. Uber raised $8.1B in their IPO. The catch: shareholders now own part of your company, and your share price becomes public pressure. Most successful IPOs happen when market share is above 30% — going public too early means a weak valuation.',
    contextTrigger: {
      condition: 'playerLevel >= 22 && !isPublic',
      message: 'You\'re approaching IPO territory. Market share of {marketShare}% — most go public above 30%.',
    },
  },

  // === Staff ===
  staff: {
    id: 'staff',
    layer2: 'Hire people to boost production, marketing, R&D, and more.',
    layer3: 'Staff members provide permanent bonuses to their department. Each role has a salary deducted every tick. C-suite hires are expensive but transformative — a COO gives +50% production, a CMO +50% marketing. Balance the salary cost against the benefit.',
    contextTrigger: {
      condition: 'staff.length === 0 && playerLevel >= 5',
      message: 'You haven\'t hired anyone yet. Staff bonuses compound — start with your weakest department.',
    },
  },
  happiness: {
    id: 'happiness',
    layer2: 'Worker satisfaction. Higher happiness = productivity multiplier.',
    layer3: 'Happiness is 0-100, driven by campus buildings (parks, gyms, cafes). It converts to a productivity multiplier: 50 happiness = 1.0x (baseline), 100 = 1.5x. Below 50 and productivity drops. Buildings have diminishing returns by category — your 3rd park gives much less than your 1st.',
    contextTrigger: {
      condition: 'happiness < 30 && staff.length > 3',
      message: 'Happiness is low ({happiness}%). Your team is dragging. Build some amenities.',
    },
  },

  // === Sales ===
  salesChannels: {
    id: 'salesChannels',
    layer2: 'How your product reaches customers. More channels = more volume.',
    layer3: 'Each sales channel has a volume capacity, conversion rate, and margin cut. Direct sales keep 100% margin but have low volume. National chains sell huge volumes but take a 40% cut. The right mix depends on your price point and production capacity.',
  },
  bizDev: {
    id: 'bizDev',
    layer2: 'One-off deals for volume boosts, cost cuts, or brand partnerships.',
    layer3: 'Biz dev deals are time-limited opportunities. They require minimum KBF scores or market share to unlock. Once you start pitching, it takes time to close. Active deals provide bonuses like +500 volume, -10% costs, or +5 brand equity. Always check requirements before committing.',
  },

  // === Grid ===
  zoneUnlock: {
    id: 'zoneUnlock',
    layer2: 'Expand your campus into new zones. Costs cash and sometimes SB.',
    layer3: 'Each zone adds building slots and connects to adjacent zones via pipes. You must expand from connected zones — no jumping to corners. Zone costs are multiplied by your current tier\'s cost multiplier, so expanding in Tier 3 costs 25x what it does in Tier 0. Plan your expansion path.',
    contextTrigger: {
      condition: 'playerLevel >= 5 && gridZones.filter(z => z.unlocked).length === 1',
      message: 'Your campus is getting cramped. Adjacent zones are available for expansion.',
    },
  },
  buildings: {
    id: 'buildings',
    layer2: 'Place buildings on open tiles. Some slots are type-restricted.',
    layer3: 'Each zone has a mix of slot types: some accept any building, others are restricted to factories, warehouses, offices, or happiness buildings. Functional buildings (factory, warehouse) go where you need capacity. Happiness buildings go where you have space. Roads and decorations fill the gaps.',
  },
  pipeConnections: {
    id: 'pipeConnections',
    layer2: 'Pipes link zones. Active when both sides have buildings.',
    layer3: 'When you unlock a new zone, pipe connections appear to adjacent zones. They light up and show animated dots when both zones have relevant buildings. Pipes are visual feedback that your campus is growing and connected. No gameplay effect — pure satisfaction.',
  },

  // === Prestige ===
  prestige: {
    id: 'prestige',
    layer2: 'Reset to a new product tier. Keep SB, lose everything else.',
    layer3: 'Prestige resets your company to zero in a new, harder product tier (higher costs, more competitors, bigger market). You keep your Strategy Blocks and unlock history. The new tier has higher SB earning potential. The decision: do you prestige early for more SB, or squeeze every last drop from the current tier?',
    contextTrigger: {
      condition: 'marketShare >= 0.75 && playerLevel >= 22',
      message: 'You dominate this market at {marketShare}%. Prestige to a harder tier for more SB?',
    },
  },
  tier: {
    id: 'tier',
    layer2: 'Your current product category. Higher tiers = bigger stakes.',
    layer3: 'Tiers go from Headphones (small, cheap, 2 competitors) to Electric Vehicles (massive market, expensive, 6 competitors). Each tier multiplies all costs — a $500 factory upgrade in Tier 0 costs $50,000 in Tier 4. But revenue scales too. Later tiers require IPO capital to compete.',
  },

  // === Meta ===
  productivityMultiplier: {
    id: 'productivityMultiplier',
    layer2: 'Bonus to production and R&D speed. Driven by happiness.',
    layer3: 'At 50 happiness your multiplier is 1.0x (baseline). At 100 it\'s 1.5x — 50% more output from the same factory and R&D setup. Below 50, it drops below 1.0x and everything slows down. Investing in happiness buildings is investing in efficiency.',
  },
  demandPerTick: {
    id: 'demandPerTick',
    layer2: 'How many units customers want to buy each tick.',
    layer3: 'Demand = market share x awareness% x market size / 100. If you have 20% share, 50% awareness, and market size 10,000: demand is 0.20 x 50/100 x 10,000/100 = 10 units/tick. Increase share (better product) or awareness (more marketing) to grow demand.',
  },
};
