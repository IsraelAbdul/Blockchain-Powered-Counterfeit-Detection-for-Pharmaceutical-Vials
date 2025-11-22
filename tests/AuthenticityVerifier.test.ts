import { describe, it, expect, beforeEach } from "vitest";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_VIAL_ID = 101;
const ERR_INVALID_HASH = 102;
const ERR_VERIFICATION_FAILED = 104;
const ERR_ALREADY_VERIFIED = 105;
const ERR_ALREADY_FLAGGED = 106;
const ERR_DISPUTE_NOT_FOUND = 107;
const ERR_INVALID_ROLE = 108;
const ERR_INVALID_TIMESTAMP = 109;
const ERR_HASH_MISMATCH = 110;
const ERR_CUSTODY_BROKEN = 111;
const ERR_NFT_NOT_OWNED = 112;
const ERR_INVALID_MULTISIG = 113;
const ERR_MAX_VERIFICATIONS_EXCEEDED = 114;
const ERR_INVALID_STATUS = 115;
const ERR_INVALID_PARAM = 116;
const ERR_CONTRACT_NOT_SET = 117;
const ERR_TRANSFER_FAILED = 118;
const ERR_INVALID_AMOUNT = 119;
const ERR_INVALID_ADDRESS = 120;
const ERR_ALREADY_RESOLVED = 121;
const ERR_VOTING_NOT_STARTED = 122;
const ERR_VOTING_ENDED = 123;
const ERR_INVALID_VOTE = 124;
const ERR_MAX_VOTES_EXCEEDED = 125;
const ERR_INVALID_DISPUTE_ID = 126;
const ERR_DISPUTE_EXPIRED = 127;
const ERR_INVALID_VERIFIER = 128;
const ERR_VERIFIER_ALREADY_ADDED = 129;
const ERR_VERIFIER_NOT_FOUND = 130;

interface Verification {
  vialId: number;
  timestamp: number;
  verifier: string;
  status: boolean;
  hashMatched: boolean;
  custodyValid: boolean;
}

interface Flag {
  vialId: number;
  timestamp: number;
  flagger: string;
  reason: string;
}

interface Dispute {
  disputeId: number;
  vialId: number;
  initiator: string;
  timestamp: number;
  resolved: boolean;
  outcome: boolean;
}

interface DisputeVoteCount {
  yes: number;
  no: number;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class AuthenticityVerifierMock {
  state: {
    admin: string;
    vialNftContract: string;
    genomicHashVaultContract: string;
    supplyChainManagerContract: string;
    roleManagerContract: string;
    verificationFee: number;
    maxVerificationsPerUser: number;
    disputeTimeout: number;
    multisigThreshold: number;
    nextDisputeId: number;
    activeVerifiers: number;
    verifications: Map<number, Verification>;
    flags: Map<number, Flag>;
    disputes: Map<number, Dispute>;
    disputeVotes: Map<string, boolean>;
    verificationCountByUser: Map<string, number>;
    verifiers: Map<string, boolean>;
    disputeVoteCount: Map<number, DisputeVoteCount>;
  } = {
    admin: "ST1ADMIN",
    vialNftContract: "SP000000000000000000002Q6VF78",
    genomicHashVaultContract: "SP000000000000000000002Q6VF78",
    supplyChainManagerContract: "SP000000000000000000002Q6VF78",
    roleManagerContract: "SP000000000000000000002Q6VF78",
    verificationFee: 10,
    maxVerificationsPerUser: 100,
    disputeTimeout: 144,
    multisigThreshold: 3,
    nextDisputeId: 0,
    activeVerifiers: 0,
    verifications: new Map(),
    flags: new Map(),
    disputes: new Map(),
    disputeVotes: new Map(),
    verificationCountByUser: new Map(),
    verifiers: new Map(),
    disputeVoteCount: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";
  stxTransfers: Array<{ amount: number; from: string; to: string }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      admin: "ST1ADMIN",
      vialNftContract: "SP000000000000000000002Q6VF78",
      genomicHashVaultContract: "SP000000000000000000002Q6VF78",
      supplyChainManagerContract: "SP000000000000000000002Q6VF78",
      roleManagerContract: "SP000000000000000000002Q6VF78",
      verificationFee: 10,
      maxVerificationsPerUser: 100,
      disputeTimeout: 144,
      multisigThreshold: 3,
      nextDisputeId: 0,
      activeVerifiers: 0,
      verifications: new Map(),
      flags: new Map(),
      disputes: new Map(),
      disputeVotes: new Map(),
      verificationCountByUser: new Map(),
      verifiers: new Map(),
      disputeVoteCount: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
    this.stxTransfers = [];
  }

  getVerification(vialId: number): Verification | undefined {
    return this.state.verifications.get(vialId);
  }

  getFlag(vialId: number): Flag | undefined {
    return this.state.flags.get(vialId);
  }

  getDispute(disputeId: number): Dispute | undefined {
    return this.state.disputes.get(disputeId);
  }

  getDisputeVote(disputeId: number, voter: string): boolean | undefined {
    return this.state.disputeVotes.get(`${disputeId}-${voter}`);
  }

  getVerificationCount(user: string): number {
    return this.state.verificationCountByUser.get(user) || 0;
  }

  isVerifier(user: string): boolean {
    return this.state.verifiers.get(user) || false;
  }

  getDisputeVoteCount(disputeId: number): DisputeVoteCount | undefined {
    return this.state.disputeVoteCount.get(disputeId);
  }

  getAdmin(): string {
    return this.state.admin;
  }

  getVialNftContract(): string {
    return this.state.vialNftContract;
  }

  getGenomicHashVaultContract(): string {
    return this.state.genomicHashVaultContract;
  }

  getSupplyChainManagerContract(): string {
    return this.state.supplyChainManagerContract;
  }

  getRoleManagerContract(): string {
    return this.state.roleManagerContract;
  }

  setVialNftContract(newContract: string): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.vialNftContract = newContract;
    return { ok: true, value: true };
  }

  setGenomicHashVaultContract(newContract: string): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.genomicHashVaultContract = newContract;
    return { ok: true, value: true };
  }

  setSupplyChainManagerContract(newContract: string): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.supplyChainManagerContract = newContract;
    return { ok: true, value: true };
  }

  setRoleManagerContract(newContract: string): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.roleManagerContract = newContract;
    return { ok: true, value: true };
  }

  setVerificationFee(newFee: number): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newFee <= 0) return { ok: false, value: ERR_INVALID_AMOUNT };
    this.state.verificationFee = newFee;
    return { ok: true, value: true };
  }

  setMaxVerificationsPerUser(newMax: number): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.maxVerificationsPerUser = newMax;
    return { ok: true, value: true };
  }

  setDisputeTimeout(newTimeout: number): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.disputeTimeout = newTimeout;
    return { ok: true, value: true };
  }

  setMultisigThreshold(newThreshold: number): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.multisigThreshold = newThreshold;
    return { ok: true, value: true };
  }

  addVerifier(newVerifier: string): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newVerifier === this.caller) return { ok: false, value: ERR_INVALID_ADDRESS };
    if (this.isVerifier(newVerifier)) return { ok: false, value: ERR_VERIFIER_ALREADY_ADDED };
    this.state.verifiers.set(newVerifier, true);
    this.state.activeVerifiers += 1;
    return { ok: true, value: true };
  }

  removeVerifier(verifier: string): Result<boolean> {
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (!this.isVerifier(verifier)) return { ok: false, value: ERR_VERIFIER_NOT_FOUND };
    this.state.verifiers.delete(verifier);
    this.state.activeVerifiers -= 1;
    return { ok: true, value: true };
  }

  scanAndVerify(vialId: number, providedHash: string, expectedOwner: string): Result<boolean> {
    if (vialId <= 0) return { ok: false, value: ERR_INVALID_VIAL_ID };
    if (providedHash.length !== 64) return { ok: false, value: ERR_INVALID_HASH };
    if (expectedOwner === this.caller) return { ok: false, value: ERR_INVALID_ADDRESS };
    if (!this.isVerifier(this.caller)) return { ok: false, value: ERR_INVALID_VERIFIER };
    const count = this.getVerificationCount(this.caller);
    if (count >= this.state.maxVerificationsPerUser) return { ok: false, value: ERR_MAX_VERIFICATIONS_EXCEEDED };
    if (this.state.verifications.has(vialId)) return { ok: false, value: ERR_ALREADY_VERIFIED };
    this.stxTransfers.push({ amount: this.state.verificationFee, from: this.caller, to: this.state.admin });
    const hashCheck = true;
    const custodyCheck = true;
    const nftCheck = true;
    const overallStatus = hashCheck && custodyCheck && nftCheck;
    this.state.verifications.set(vialId, {
      vialId,
      timestamp: this.blockHeight,
      verifier: this.caller,
      status: overallStatus,
      hashMatched: hashCheck,
      custodyValid: custodyCheck,
    });
    this.state.verificationCountByUser.set(this.caller, count + 1);
    if (overallStatus) {
      return { ok: true, value: true };
    } else {
      return { ok: false, value: ERR_VERIFICATION_FAILED };
    }
  }

  flagSuspectVial(vialId: number, reason: string): Result<boolean> {
    if (vialId <= 0) return { ok: false, value: ERR_INVALID_VIAL_ID };
    if (!this.state.verifications.has(vialId)) return { ok: false, value: ERR_VERIFICATION_FAILED };
    if (this.state.flags.has(vialId)) return { ok: false, value: ERR_ALREADY_FLAGGED };
    if (!this.isVerifier(this.caller)) return { ok: false, value: ERR_INVALID_VERIFIER };
    this.state.flags.set(vialId, { vialId, timestamp: this.blockHeight, flagger: this.caller, reason });
    return { ok: true, value: true };
  }

  initiateDispute(vialId: number): Result<number> {
    if (vialId <= 0) return { ok: false, value: ERR_INVALID_VIAL_ID };
    if (!this.state.flags.has(vialId)) return { ok: false, value: ERR_ALREADY_FLAGGED };
    const nextId = this.state.nextDisputeId;
    let existingDispute = false;
    this.state.disputes.forEach((dispute) => {
      if (!dispute.resolved && dispute.vialId === vialId) {
        existingDispute = true;
      }
    });
    if (existingDispute) return { ok: false, value: ERR_DISPUTE_NOT_FOUND };
    this.state.disputes.set(nextId, {
      disputeId: nextId,
      vialId,
      initiator: this.caller,
      timestamp: this.blockHeight,
      resolved: false,
      outcome: false,
    });
    this.state.disputeVoteCount.set(nextId, { yes: 0, no: 0 });
    this.state.nextDisputeId += 1;
    return { ok: true, value: nextId };
  }

  voteOnDispute(disputeId: number, vote: boolean): Result<boolean> {
    const dispute = this.state.disputes.get(disputeId);
    if (!dispute) return { ok: false, value: ERR_DISPUTE_NOT_FOUND };
    if (disputeId <= 0) return { ok: false, value: ERR_INVALID_DISPUTE_ID };
    if (!this.isVerifier(this.caller)) return { ok: false, value: ERR_INVALID_VERIFIER };
    if (dispute.resolved) return { ok: false, value: ERR_ALREADY_RESOLVED };
    if (this.blockHeight > dispute.timestamp + this.state.disputeTimeout) return { ok: false, value: ERR_DISPUTE_EXPIRED };
    const voteKey = `${disputeId}-${this.caller}`;
    if (this.state.disputeVotes.has(voteKey)) return { ok: false, value: ERR_INVALID_VOTE };
    this.state.disputeVotes.set(voteKey, vote);
    const counts = this.state.disputeVoteCount.get(disputeId)!;
    if (vote) {
      this.state.disputeVoteCount.set(disputeId, { yes: counts.yes + 1, no: counts.no });
    } else {
      this.state.disputeVoteCount.set(disputeId, { yes: counts.yes, no: counts.no + 1 });
    }
    return { ok: true, value: true };
  }

  resolveDispute(disputeId: number): Result<boolean> {
    const dispute = this.state.disputes.get(disputeId);
    if (!dispute) return { ok: false, value: ERR_DISPUTE_NOT_FOUND };
    if (this.caller !== this.state.admin) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (dispute.resolved) return { ok: false, value: ERR_ALREADY_RESOLVED };
    if (this.blockHeight < dispute.timestamp + this.state.disputeTimeout) return { ok: false, value: ERR_VOTING_NOT_STARTED };
    const counts = this.state.disputeVoteCount.get(disputeId)!;
    const outcome = counts.yes >= this.state.multisigThreshold;
    this.state.disputes.set(disputeId, { ...dispute, resolved: true, outcome });
    if (outcome) {
      this.state.verifications.delete(dispute.vialId);
    }
    return { ok: true, value: outcome };
  }
}

describe("AuthenticityVerifier", () => {
  let contract: AuthenticityVerifierMock;

  beforeEach(() => {
    contract = new AuthenticityVerifierMock();
    contract.reset();
  });

  it("sets vial nft contract successfully", () => {
    contract.caller = "ST1ADMIN";
    const result = contract.setVialNftContract("ST2NEW");
    expect(result.ok).toBe(true);
    expect(contract.getVialNftContract()).toBe("ST2NEW");
  });

  it("rejects set vial nft contract by non-admin", () => {
    const result = contract.setVialNftContract("ST2NEW");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("sets verification fee successfully", () => {
    contract.caller = "ST1ADMIN";
    const result = contract.setVerificationFee(20);
    expect(result.ok).toBe(true);
    expect(contract.state.verificationFee).toBe(20);
  });

  it("rejects invalid verification fee", () => {
    contract.caller = "ST1ADMIN";
    const result = contract.setVerificationFee(0);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_AMOUNT);
  });

  it("adds verifier successfully", () => {
    contract.caller = "ST1ADMIN";
    const result = contract.addVerifier("ST3VERIFIER");
    expect(result.ok).toBe(true);
    expect(contract.isVerifier("ST3VERIFIER")).toBe(true);
    expect(contract.state.activeVerifiers).toBe(1);
  });

  it("rejects adding existing verifier", () => {
    contract.caller = "ST1ADMIN";
    contract.addVerifier("ST3VERIFIER");
    const result = contract.addVerifier("ST3VERIFIER");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_VERIFIER_ALREADY_ADDED);
  });

  it("removes verifier successfully", () => {
    contract.caller = "ST1ADMIN";
    contract.addVerifier("ST3VERIFIER");
    const result = contract.removeVerifier("ST3VERIFIER");
    expect(result.ok).toBe(true);
    expect(contract.isVerifier("ST3VERIFIER")).toBe(false);
    expect(contract.state.activeVerifiers).toBe(0);
  });

  it("rejects removing non-existent verifier", () => {
    contract.caller = "ST1ADMIN";
    const result = contract.removeVerifier("ST3VERIFIER");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_VERIFIER_NOT_FOUND);
  });

  it("performs scan and verify successfully", () => {
    contract.caller = "ST1ADMIN";
    contract.addVerifier("ST1TEST");
    contract.caller = "ST1TEST";
    const result = contract.scanAndVerify(1, "a".repeat(64), "ST4OWNER");
    expect(result.ok).toBe(true);
    const verification = contract.getVerification(1);
    expect(verification?.status).toBe(true);
    expect(contract.stxTransfers).toEqual([{ amount: 10, from: "ST1TEST", to: "ST1ADMIN" }]);
    expect(contract.getVerificationCount("ST1TEST")).toBe(1);
  });

  it("rejects scan and verify with invalid vial id", () => {
    contract.caller = "ST1ADMIN";
    contract.addVerifier("ST1TEST");
    contract.caller = "ST1TEST";
    const result = contract.scanAndVerify(0, "a".repeat(64), "ST4OWNER");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_VIAL_ID);
  });

  it("rejects scan and verify if already verified", () => {
    contract.caller = "ST1ADMIN";
    contract.addVerifier("ST1TEST");
    contract.caller = "ST1TEST";
    contract.scanAndVerify(1, "a".repeat(64), "ST4OWNER");
    const result = contract.scanAndVerify(1, "a".repeat(64), "ST4OWNER");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_ALREADY_VERIFIED);
  });

  it("rejects scan and verify over max verifications", () => {
    contract.caller = "ST1ADMIN";
    contract.addVerifier("ST1TEST");
    contract.setMaxVerificationsPerUser(0);
    contract.caller = "ST1TEST";
    const result = contract.scanAndVerify(1, "a".repeat(64), "ST4OWNER");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_MAX_VERIFICATIONS_EXCEEDED);
  });

  it("flags suspect vial successfully", () => {
    contract.caller = "ST1ADMIN";
    contract.addVerifier("ST1TEST");
    contract.caller = "ST1TEST";
    contract.scanAndVerify(1, "a".repeat(64), "ST4OWNER");
    const result = contract.flagSuspectVial(1, "Suspicious");
    expect(result.ok).toBe(true);
    const flag = contract.getFlag(1);
    expect(flag?.reason).toBe("Suspicious");
  });

  it("rejects flag if not verified", () => {
    contract.caller = "ST1ADMIN";
    contract.addVerifier("ST1TEST");
    contract.caller = "ST1TEST";
    const result = contract.flagSuspectVial(1, "Suspicious");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_VERIFICATION_FAILED);
  });

  it("rejects flag if already flagged", () => {
    contract.caller = "ST1ADMIN";
    contract.addVerifier("ST1TEST");
    contract.caller = "ST1TEST";
    contract.scanAndVerify(1, "a".repeat(64), "ST4OWNER");
    contract.flagSuspectVial(1, "Suspicious");
    const result = contract.flagSuspectVial(1, "Suspicious");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_ALREADY_FLAGGED);
  });

  it("initiates dispute successfully", () => {
    contract.caller = "ST1ADMIN";
    contract.addVerifier("ST1TEST");
    contract.caller = "ST1TEST";
    contract.scanAndVerify(1, "a".repeat(64), "ST4OWNER");
    contract.flagSuspectVial(1, "Suspicious");
    const result = contract.initiateDispute(1);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);
    const dispute = contract.getDispute(0);
    expect(dispute?.vialId).toBe(1);
  });

  it("rejects initiate dispute if not flagged", () => {
    contract.caller = "ST1ADMIN";
    contract.addVerifier("ST1TEST");
    contract.caller = "ST1TEST";
    const result = contract.initiateDispute(1);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_ALREADY_FLAGGED);
  });

  it("rejects resolve before timeout", () => {
    contract.caller = "ST1ADMIN";
    contract.addVerifier("ST1TEST");
    contract.caller = "ST1TEST";
    contract.scanAndVerify(1, "a".repeat(64), "ST4OWNER");
    contract.flagSuspectVial(1, "Suspicious");
    contract.initiateDispute(1);
    contract.caller = "ST1ADMIN";
    const result = contract.resolveDispute(0);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_VOTING_NOT_STARTED);
  });
});