export interface Account {
    id: number;
    accountNumber: string;
    username: string;
    holderName: string;
    balance: number;
    status: string;
}

export interface CreateAccountRequest {
    username: string;
    password: string;
    holderName: string;
    initialBalance: number;
}

export interface LoginRequest {
    username: string;
    password: string;
}

export interface TransferRequest {
    fromAccountId: number;
    toAccountId: number;
    amount: number;
    idempotencyKey: string;
}

export interface TransferResponse {
    transactionId: string;
    status: string;
    message: string;
    debitedFrom: number;
    creditedTo: number;
    amount: number;
}

export interface Transaction {
    id: string;
    fromAccountId: number;
    toAccountId: number;
    amount: number;
    status: string;
    createdOn: string;
}

// ── Reward Module ─────────────────────────────────────────────────────────────

export interface RewardEntry {
    id: number;
    transactionId: string;
    pointsEarned: number;
    createdOn: string;
}

export interface RewardRedemptionEntry {
    id: number;
    pointsRedeemed: number;
    amountCredited: number;
    redeemedOn: string;
}

export interface RewardSummary {
    accountId: number;
    totalPoints: number;       // All-time earned
    redeemedPoints: number;    // Total redeemed
    availablePoints: number;   // totalPoints - redeemedPoints
    history: RewardEntry[];
    redemptionHistory: RewardRedemptionEntry[];
}

export interface RewardRedemptionRequest {
    points: number;
}

export interface RewardRedemptionResponse {
    pointsRedeemed: number;
    amountCredited: number;
    availablePoints: number;
    newBalance: number;
    message: string;
}
