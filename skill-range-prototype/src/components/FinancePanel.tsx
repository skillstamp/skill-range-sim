import type { GameState, DebtType, InvestmentType } from '../game/types';
import { DEBT_OPTIONS, INVESTMENTS, TIER_CONFIGS } from '../game/config';

interface FinancePanelProps {
  state: GameState;
  onTakeDebt: (debtType: DebtType, amount: number) => void;
  onRepayDebt: (debtIndex: number) => void;
  onMakeInvestment: (investmentType: InvestmentType, amount: number) => void;
  onDoIPO: () => void;
  playerLevel: number;
}

const FIN_COLOR = '#D9B44A';

const FinancePanel: React.FC<FinancePanelProps> = ({
  state,
  onTakeDebt,
  onRepayDebt,
  onMakeInvestment,
  onDoIPO,
  playerLevel,
}) => {
  const tierConfig = TIER_CONFIGS[state.currentTierId];
  const { cash, debts, investments, isPublic, sharePrice, sharesOutstanding } = state;

  // Calculate income and expenses per tick (approximate display values)
  const totalDebtInterest = debts.reduce(
    (sum, d) => sum + d.balance * d.interestRatePerTick,
    0
  );
  const totalInvestmentReturn = investments.reduce(
    (sum, inv) => sum + inv.principal * inv.returnRate,
    0
  );
  const totalDebtBalance = debts.reduce((sum, d) => sum + d.balance, 0);
  const totalInvested = investments.reduce((sum, inv) => sum + inv.principal, 0);

  // Filter debt and investment options by playerLevel
  const availableDebtOptions = DEBT_OPTIONS.filter(
    (d) => d.unlockLevel <= playerLevel
  );
  const availableInvestmentOptions = INVESTMENTS.filter(
    (inv) => inv.unlockLevel <= playerLevel
  );

  return (
    <div className="flex flex-col gap-4 p-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <div
          className="w-3 h-3 rounded-full"
          style={{ backgroundColor: FIN_COLOR }}
        />
        <h2 className="text-lg font-semibold text-gray-100">Finance</h2>
      </div>

      {/* Cash Summary */}
      <div className="bg-gray-800 rounded-lg p-4">
        <div className="flex justify-between items-center mb-3">
          <span className="text-sm text-gray-400">Cash on Hand</span>
          <span
            className="text-2xl font-bold"
            style={{ color: FIN_COLOR }}
          >
            ${cash.toLocaleString()}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col">
            <span className="text-xs text-gray-500">Investment Income/tick</span>
            <span className="text-sm font-medium" style={{ color: '#4AD9A5' }}>
              +${totalInvestmentReturn.toFixed(2)}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-gray-500">Debt Interest/tick</span>
            <span className="text-sm font-medium" style={{ color: '#F45532' }}>
              -${totalDebtInterest.toFixed(2)}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-gray-500">Total Invested</span>
            <span className="text-sm text-gray-200">
              ${totalInvested.toLocaleString()}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-gray-500">Total Debt</span>
            <span className="text-sm text-gray-200">
              ${totalDebtBalance.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Public Company Info */}
      {isPublic && (
        <div className="bg-gray-800 rounded-lg p-4" style={{ borderLeft: `3px solid ${FIN_COLOR}` }}>
          <h3 className="text-sm font-medium text-gray-300 mb-2">
            Public Company
          </h3>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="flex flex-col">
              <span className="text-xs text-gray-500">Share Price</span>
              <span className="text-gray-200">
                ${sharePrice.toFixed(2)}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-xs text-gray-500">Shares Outstanding</span>
              <span className="text-gray-200">
                {sharesOutstanding.toLocaleString()}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-xs text-gray-500">Market Cap</span>
              <span className="font-medium" style={{ color: FIN_COLOR }}>
                ${(sharePrice * sharesOutstanding).toLocaleString()}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-xs text-gray-500">Dividend/Share</span>
              <span className="text-gray-200">
                ${state.dividendPerShare.toFixed(4)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Debt Section — level 6+ */}
      {playerLevel >= 6 && (
        <div className="bg-gray-800 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-300 mb-3">Debt</h3>

          {/* Active debts */}
          {debts.length > 0 && (
            <div className="flex flex-col gap-2 mb-3">
              {debts.map((debt, idx) => {
                const interest = debt.balance * debt.interestRatePerTick;
                return (
                  <div
                    key={idx}
                    className="bg-gray-700 rounded p-3 flex justify-between items-center"
                  >
                    <div className="flex flex-col">
                      <span className="text-sm text-gray-200">
                        {debt.type === 'revolver'
                          ? 'Credit Line'
                          : debt.type === 'termShort'
                          ? 'Short-Term Loan'
                          : debt.type === 'termLong'
                          ? 'Long-Term Loan'
                          : debt.type === 'bondIssuance'
                          ? 'Bonds'
                          : 'Equity'}
                      </span>
                      <span className="text-xs text-gray-500">
                        Balance: ${debt.balance.toLocaleString()} |
                        Interest: ${interest.toFixed(2)}/tick
                      </span>
                      {debt.termTicks > 0 && (
                        <span className="text-xs text-gray-500">
                          {debt.ticksRemaining.toLocaleString()} ticks remaining
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => onRepayDebt(idx)}
                      className="px-3 py-1 rounded text-sm bg-gray-600 hover:bg-gray-500 text-gray-300 transition-colors"
                    >
                      Repay
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {debts.length === 0 && (
            <p className="text-xs text-gray-500 mb-3">No active debt</p>
          )}

          {/* Take Loan buttons */}
          <div className="flex flex-wrap gap-2">
            {availableDebtOptions.map((opt) => {
              // Skip equity type here — that's handled by IPO button
              if (opt.type === 'equity') return null;
              const maxAmount = opt.maxAmount * tierConfig.costMultiplier;
              return (
                <button
                  key={opt.type}
                  onClick={() => onTakeDebt(opt.type, maxAmount)}
                  className="px-3 py-1 rounded text-sm bg-gray-700 hover:bg-gray-600 text-gray-300 transition-colors"
                  title={`${opt.name}: up to $${maxAmount.toLocaleString()} at ${(
                    opt.interestPerTick * 100
                  ).toFixed(3)}%/tick`}
                >
                  {opt.name}
                  <span className="ml-1 text-xs text-gray-500">
                    (${maxAmount.toLocaleString()})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Investment Section — level 12+ */}
      {playerLevel >= 12 && (
        <div className="bg-gray-800 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-300 mb-3">
            Investments
          </h3>

          {/* Active investments */}
          {investments.length > 0 && (
            <div className="flex flex-col gap-2 mb-3">
              {investments.map((inv, idx) => {
                const returnPerTick = inv.principal * inv.returnRate;
                return (
                  <div
                    key={idx}
                    className="bg-gray-700 rounded p-3"
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-200">
                        {inv.type === 'checking'
                          ? 'Checking'
                          : inv.type === 'cd5'
                          ? '5-Day CD'
                          : inv.type === 'cd10'
                          ? '10-Day CD'
                          : inv.type === 'cd30'
                          ? '30-Day CD'
                          : inv.type === 'bonds'
                          ? 'Bonds'
                          : inv.type === 'stocks'
                          ? 'Stocks'
                          : 'Real Estate'}
                      </span>
                      <span className="text-sm" style={{ color: '#4AD9A5' }}>
                        +${returnPerTick.toFixed(2)}/tick
                      </span>
                    </div>
                    <div className="flex justify-between text-xs text-gray-500 mt-1">
                      <span>
                        Principal: ${inv.principal.toLocaleString()}
                      </span>
                      <span>
                        Return: {(inv.returnRate * 100).toFixed(4)}%/tick
                      </span>
                    </div>
                    {inv.lockupTicks > 0 && (
                      <div className="mt-1">
                        <div className="flex justify-between text-xs text-gray-500 mb-1">
                          <span>Lockup remaining</span>
                          <span>
                            {inv.ticksRemaining.toLocaleString()} /{' '}
                            {inv.lockupTicks.toLocaleString()} ticks
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-gray-600 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${
                                inv.lockupTicks > 0
                                  ? ((inv.lockupTicks - inv.ticksRemaining) /
                                      inv.lockupTicks) *
                                    100
                                  : 100
                              }%`,
                              backgroundColor: FIN_COLOR,
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {investments.length === 0 && (
            <p className="text-xs text-gray-500 mb-3">No active investments</p>
          )}

          {/* Invest buttons */}
          <div className="flex flex-wrap gap-2">
            {availableInvestmentOptions.map((opt) => (
              <button
                key={opt.type}
                onClick={() => onMakeInvestment(opt.type, 1000)}
                className="px-3 py-1 rounded text-sm bg-gray-700 hover:bg-gray-600 text-gray-300 transition-colors"
                title={`${opt.name}: ${(opt.returnPerTick * 100).toFixed(
                  4
                )}%/tick return${
                  opt.lockupTicks > 0
                    ? `, ${opt.lockupTicks} tick lockup`
                    : ''
                }`}
              >
                {opt.name}
                <span className="ml-1 text-xs text-gray-500">
                  ({(opt.returnPerTick * 100).toFixed(2)}%)
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* IPO Button — level 25+ */}
      {playerLevel >= 25 && !isPublic && (
        <div className="bg-gray-800 rounded-lg p-4">
          <h3 className="text-sm font-medium text-gray-300 mb-3">
            Initial Public Offering
          </h3>
          <div className="mb-3 text-sm text-gray-400">
            <p>
              Take your company public. Raise massive capital by selling shares
              on the open market.
            </p>
            <div className="mt-2 flex justify-between">
              <span className="text-xs text-gray-500">Estimated Valuation</span>
              <span
                className="text-sm font-bold"
                style={{ color: FIN_COLOR }}
              >
                ${(cash * 10 + state.totalRevenue * 2).toLocaleString()}
              </span>
            </div>
          </div>
          <button
            onClick={onDoIPO}
            className="w-full py-3 rounded-lg text-lg font-bold transition-colors"
            style={{
              backgroundColor: FIN_COLOR,
              color: '#111',
            }}
            onMouseEnter={(e) => {
              (e.target as HTMLButtonElement).style.backgroundColor = '#E5C355';
            }}
            onMouseLeave={(e) => {
              (e.target as HTMLButtonElement).style.backgroundColor = FIN_COLOR;
            }}
          >
            Go Public -- IPO
          </button>
        </div>
      )}
    </div>
  );
};

export default FinancePanel;
