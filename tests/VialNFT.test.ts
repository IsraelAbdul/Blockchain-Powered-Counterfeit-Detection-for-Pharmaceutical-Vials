// vial-nft.test.ts

import { describe, it, expect, beforeEach } from "vitest";
import { uintCV, stringAsciiCV, bufferCV, principalCV, someCV, listCV, tupleCV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_TOKEN_ID = 101;
const ERR_INVALID_METADATA_URI = 102;
const ERR_INVALID_GENOMIC_HASH = 103;
const ERR_TOKEN_NOT_FOUND = 105;
const ERR_MINT_LIMIT_EXCEEDED = 108;
const ERR_INVALID_OWNER = 109;
const ERR_INVALID_RECIPIENT = 110;
const ERR_METADATA_FROZEN = 111;
const ERR_INVALID_AUTHORITY = 112;
const ERR_PAUSED = 113;
const ERR_INVALID_BATCH_SIZE = 114;
const ERR_AUTHORITY_NOT_SET = 116;
const ERR_INVALID_UPDATE_PARAM = 119;

interface TokenMetadata {
  uri: string;
  genomicHash: Uint8Array;
}

interface HistoryEntry {
  timestamp: number;
  action: string;
  from: string;
  to: string | null;
}

interface Result<T, E> {
  ok: boolean;
  value: T | E;
}

class VialNFTMock {
  state: {
    contractOwner: string;
    nextTokenId: number;
    mintLimit: number;
    paused: boolean;
    metadataFrozen: boolean;
    authorityContract: string | null;
    tokenMetadata: Map<number, TokenMetadata>;
    tokenOwners: Map<number, string>;
    tokenStatus: Map<number, boolean>;
    authorities: Map<string, boolean>;
    tokenHistory: Map<number, HistoryEntry[]>;
  } = {
    contractOwner: "ST1TEST",
    nextTokenId: 1,
    mintLimit: 1000000,
    paused: false,
    metadataFrozen: false,
    authorityContract: null,
    tokenMetadata: new Map(),
    tokenOwners: new Map(),
    tokenStatus: new Map(),
    authorities: new Map(),
    tokenHistory: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";
  nftMints: Array<{ tokenId: number; recipient: string }> = [];
  nftTransfers: Array<{ tokenId: number; from: string; to: string }> = [];
  nftBurns: Array<{ tokenId: number; owner: string }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      contractOwner: "ST1TEST",
      nextTokenId: 1,
      mintLimit: 1000000,
      paused: false,
      metadataFrozen: false,
      authorityContract: null,
      tokenMetadata: new Map(),
      tokenOwners: new Map(),
      tokenStatus: new Map(),
      authorities: new Map(),
      tokenHistory: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
    this.nftMints = [];
    this.nftTransfers = [];
    this.nftBurns = [];
  }

  getLastTokenId(): Result<number, number> {
    return { ok: true, value: this.state.nextTokenId - 1 };
  }

  getTokenUri(tokenId: number): Result<string | null, number> {
    const metadata = this.state.tokenMetadata.get(tokenId);
    return metadata ? { ok: true, value: metadata.uri } : { ok: true, value: null };
  }

  getOwner(tokenId: number): Result<string | null, number> {
    const owner = this.state.tokenOwners.get(tokenId);
    return { ok: true, value: owner || null };
  }

  getGenomicHash(tokenId: number): Result<Uint8Array, number> {
    const metadata = this.state.tokenMetadata.get(tokenId);
    return metadata ? { ok: true, value: metadata.genomicHash } : { ok: false, value: ERR_TOKEN_NOT_FOUND };
  }

  getTokenStatus(tokenId: number): Result<boolean, number> {
    return { ok: true, value: this.state.tokenStatus.get(tokenId) || false };
  }

  getTokenHistory(tokenId: number): Result<HistoryEntry[], number> {
    return { ok: true, value: this.state.tokenHistory.get(tokenId) || [] };
  }

  isAuthority(user: string): Result<boolean, number> {
    return { ok: true, value: this.state.authorities.get(user) || false };
  }

  setContractOwner(newOwner: string): Result<boolean, number> {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.contractOwner = newOwner;
    return { ok: true, value: true };
  }

  setMintLimit(newLimit: number): Result<boolean, number> {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newLimit <= 0) return { ok: false, value: ERR_INVALID_UPDATE_PARAM };
    this.state.mintLimit = newLimit;
    return { ok: true, value: true };
  }

  pauseContract(): Result<boolean, number> {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.paused = true;
    return { ok: true, value: true };
  }

  unpauseContract(): Result<boolean, number> {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.paused = false;
    return { ok: true, value: true };
  }

  freezeMetadata(): Result<boolean, number> {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (this.state.metadataFrozen) return { ok: false, value: ERR_METADATA_FROZEN };
    this.state.metadataFrozen = true;
    return { ok: true, value: true };
  }

  addAuthority(newAuthority: string): Result<boolean, number> {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (this.state.authorities.has(newAuthority)) return { ok: false, value: ERR_INVALID_AUTHORITY };
    this.state.authorities.set(newAuthority, true);
    return { ok: true, value: true };
  }

  removeAuthority(oldAuthority: string): Result<boolean, number> {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (!this.state.authorities.has(oldAuthority)) return { ok: false, value: ERR_INVALID_AUTHORITY };
    this.state.authorities.delete(oldAuthority);
    return { ok: true, value: true };
  }

  setAuthorityContract(contractPrincipal: string): Result<boolean, number> {
    if (this.caller !== this.state.contractOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (this.state.authorityContract !== null) return { ok: false, value: ERR_AUTHORITY_NOT_SET };
    this.state.authorityContract = contractPrincipal;
    return { ok: true, value: true };
  }

  mint(recipient: string, uri: string, genomicHash: Uint8Array): Result<number, number> {
    if (this.state.paused) return { ok: false, value: ERR_PAUSED };
    if (this.caller !== this.state.contractOwner && !this.state.authorities.get(this.caller)) return { ok: false, value: ERR_NOT_AUTHORIZED };
    const tokenId = this.state.nextTokenId;
    if (tokenId >= this.state.mintLimit) return { ok: false, value: ERR_MINT_LIMIT_EXCEEDED };
    if (uri.length === 0 || uri.length > 256) return { ok: false, value: ERR_INVALID_METADATA_URI };
    if (genomicHash.length !== 32) return { ok: false, value: ERR_INVALID_GENOMIC_HASH };
    if (recipient === this.caller) return { ok: false, value: ERR_INVALID_RECIPIENT };
    this.nftMints.push({ tokenId, recipient });
    this.state.tokenMetadata.set(tokenId, { uri, genomicHash });
    this.state.tokenOwners.set(tokenId, recipient);
    this.state.tokenStatus.set(tokenId, true);
    const history = this.state.tokenHistory.get(tokenId) || [];
    if (history.length < 100) {
      history.push({ timestamp: this.blockHeight, action: "mint", from: this.caller, to: recipient });
      this.state.tokenHistory.set(tokenId, history);
    }
    this.state.nextTokenId++;
    return { ok: true, value: tokenId };
  }

  transfer(tokenId: number, sender: string, recipient: string): Result<boolean, number> {
    if (this.state.paused) return { ok: false, value: ERR_PAUSED };
    if (tokenId <= 0) return { ok: false, value: ERR_INVALID_TOKEN_ID };
    if (this.state.tokenOwners.get(tokenId) !== sender) return { ok: false, value: ERR_INVALID_OWNER };
    if (recipient === this.caller) return { ok: false, value: ERR_INVALID_RECIPIENT };
    if (this.caller !== sender) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.nftTransfers.push({ tokenId, from: sender, to: recipient });
    this.state.tokenOwners.set(tokenId, recipient);
    const history = this.state.tokenHistory.get(tokenId) || [];
    if (history.length < 100) {
      history.push({ timestamp: this.blockHeight, action: "transfer", from: sender, to: recipient });
      this.state.tokenHistory.set(tokenId, history);
    }
    return { ok: true, value: true };
  }

  burn(tokenId: number, owner: string): Result<boolean, number> {
    if (this.state.paused) return { ok: false, value: ERR_PAUSED };
    if (tokenId <= 0) return { ok: false, value: ERR_INVALID_TOKEN_ID };
    if (this.state.tokenOwners.get(tokenId) !== owner) return { ok: false, value: ERR_INVALID_OWNER };
    if (this.caller !== owner && !this.state.authorities.get(this.caller)) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.nftBurns.push({ tokenId, owner });
    this.state.tokenMetadata.delete(tokenId);
    this.state.tokenOwners.delete(tokenId);
    this.state.tokenStatus.set(tokenId, false);
    const history = this.state.tokenHistory.get(tokenId) || [];
    if (history.length < 100) {
      history.push({ timestamp: this.blockHeight, action: "burn", from: owner, to: null });
      this.state.tokenHistory.set(tokenId, history);
    }
    return { ok: true, value: true };
  }

  updateMetadata(tokenId: number, newUri: string, newGenomicHash: Uint8Array): Result<boolean, number> {
    if (this.state.paused) return { ok: false, value: ERR_PAUSED };
    if (this.state.metadataFrozen) return { ok: false, value: ERR_METADATA_FROZEN };
    if (tokenId <= 0) return { ok: false, value: ERR_INVALID_TOKEN_ID };
    if (!this.state.tokenMetadata.has(tokenId)) return { ok: false, value: ERR_TOKEN_NOT_FOUND };
    if (this.caller !== this.state.contractOwner && !this.state.authorities.get(this.caller)) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (newUri.length === 0 || newUri.length > 256) return { ok: false, value: ERR_INVALID_METADATA_URI };
    if (newGenomicHash.length !== 32) return { ok: false, value: ERR_INVALID_GENOMIC_HASH };
    this.state.tokenMetadata.set(tokenId, { uri: newUri, genomicHash: newGenomicHash });
    const history = this.state.tokenHistory.get(tokenId) || [];
    if (history.length < 100) {
      history.push({ timestamp: this.blockHeight, action: "update-metadata", from: this.caller, to: null });
      this.state.tokenHistory.set(tokenId, history);
    }
    return { ok: true, value: true };
  }

  batchMint(recipients: string[], uris: string[], hashes: Uint8Array[]): Result<number, number> {
    const len = recipients.length;
    if (this.state.paused) return { ok: false, value: ERR_PAUSED };
    if (len !== uris.length || len !== hashes.length) return { ok: false, value: ERR_INVALID_BATCH_SIZE };
    if (len > 10) return { ok: false, value: ERR_INVALID_BATCH_SIZE };
    if (this.caller !== this.state.contractOwner && !this.state.authorities.get(this.caller)) return { ok: false, value: ERR_NOT_AUTHORIZED };
    let count = 0;
    for (let i = 0; i < len; i++) {
      const tokenId = this.state.nextTokenId + count;
      if (tokenId >= this.state.mintLimit) return { ok: false, value: ERR_MINT_LIMIT_EXCEEDED };
      if (uris[i].length === 0 || uris[i].length > 256) return { ok: false, value: ERR_INVALID_METADATA_URI };
      if (hashes[i].length !== 32) return { ok: false, value: ERR_INVALID_GENOMIC_HASH };
      if (recipients[i] === this.caller) return { ok: false, value: ERR_INVALID_RECIPIENT };
      this.nftMints.push({ tokenId, recipient: recipients[i] });
      this.state.tokenMetadata.set(tokenId, { uri: uris[i], genomicHash: hashes[i] });
      this.state.tokenOwners.set(tokenId, recipients[i]);
      this.state.tokenStatus.set(tokenId, true);
      const history = this.state.tokenHistory.get(tokenId) || [];
      if (history.length < 100) {
        history.push({ timestamp: this.blockHeight, action: "mint", from: this.caller, to: recipients[i] });
        this.state.tokenHistory.set(tokenId, history);
      }
      count++;
    }
    this.state.nextTokenId += count;
    return { ok: true, value: count };
  }

  setTokenStatus(tokenId: number, newStatus: boolean): Result<boolean, number> {
    if (this.state.paused) return { ok: false, value: ERR_PAUSED };
    if (tokenId <= 0) return { ok: false, value: ERR_INVALID_TOKEN_ID };
    if (!this.state.tokenOwners.has(tokenId)) return { ok: false, value: ERR_TOKEN_NOT_FOUND };
    if (this.caller !== this.state.contractOwner && !this.state.authorities.get(this.caller)) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.tokenStatus.set(tokenId, newStatus);
    const history = this.state.tokenHistory.get(tokenId) || [];
    if (history.length < 100) {
      history.push({ timestamp: this.blockHeight, action: newStatus ? "activate" : "deactivate", from: this.caller, to: null });
      this.state.tokenHistory.set(tokenId, history);
    }
    return { ok: true, value: true };
  }
}

describe("VialNFT", () => {
  let contract: VialNFTMock;

  beforeEach(() => {
    contract = new VialNFTMock();
    contract.reset();
  });

  it("mints a token successfully", () => {
    const genomicHash = new Uint8Array(32).fill(0);
    const result = contract.mint("ST2RECIPIENT", "ipfs://example", genomicHash);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(1);
    expect(contract.state.tokenMetadata.get(1)).toEqual({ uri: "ipfs://example", genomicHash });
    expect(contract.state.tokenOwners.get(1)).toBe("ST2RECIPIENT");
    expect(contract.state.tokenStatus.get(1)).toBe(true);
    expect(contract.nftMints).toEqual([{ tokenId: 1, recipient: "ST2RECIPIENT" }]);
    const history = contract.getTokenHistory(1).value as HistoryEntry[];
    expect(history.length).toBe(1);
    expect(history[0].action).toBe("mint");
  });

  it("rejects mint when paused", () => {
    contract.pauseContract();
    const genomicHash = new Uint8Array(32).fill(0);
    const result = contract.mint("ST2RECIPIENT", "ipfs://example", genomicHash);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_PAUSED);
  });

  it("rejects mint by unauthorized caller", () => {
    contract.caller = "ST3UNAUTH";
    const genomicHash = new Uint8Array(32).fill(0);
    const result = contract.mint("ST2RECIPIENT", "ipfs://example", genomicHash);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("transfers a token successfully", () => {
    const genomicHash = new Uint8Array(32).fill(0);
    contract.mint("ST2OWNER", "ipfs://example", genomicHash);
    contract.caller = "ST2OWNER";
    const result = contract.transfer(1, "ST2OWNER", "ST3NEW");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.tokenOwners.get(1)).toBe("ST3NEW");
    expect(contract.nftTransfers).toEqual([{ tokenId: 1, from: "ST2OWNER", to: "ST3NEW" }]);
    const history = contract.getTokenHistory(1).value as HistoryEntry[];
    expect(history.length).toBe(2);
    expect(history[1].action).toBe("transfer");
  });

  it("rejects transfer by non-owner", () => {
    const genomicHash = new Uint8Array(32).fill(0);
    contract.mint("ST2RECIPIENT", "ipfs://example", genomicHash);
    contract.caller = "ST3UNAUTH";
    const result = contract.transfer(1, "ST2RECIPIENT", "ST4NEW");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("burns a token successfully", () => {
    const genomicHash = new Uint8Array(32).fill(0);
    contract.mint("ST2OWNER", "ipfs://example", genomicHash);
    contract.caller = "ST2OWNER";
    const result = contract.burn(1, "ST2OWNER");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.tokenMetadata.has(1)).toBe(false);
    expect(contract.state.tokenOwners.has(1)).toBe(false);
    expect(contract.state.tokenStatus.get(1)).toBe(false);
    expect(contract.nftBurns).toEqual([{ tokenId: 1, owner: "ST2OWNER" }]);
    const history = contract.getTokenHistory(1).value as HistoryEntry[];
    expect(history.length).toBe(2);
    expect(history[1].action).toBe("burn");
  });

  it("rejects burn by non-owner non-authority", () => {
    const genomicHash = new Uint8Array(32).fill(0);
    contract.mint("ST2RECIPIENT", "ipfs://example", genomicHash);
    contract.caller = "ST3UNAUTH";
    const result = contract.burn(1, "ST2RECIPIENT");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("updates metadata successfully", () => {
    const genomicHash = new Uint8Array(32).fill(0);
    contract.mint("ST2RECIPIENT", "ipfs://old", genomicHash);
    const newGenomicHash = new Uint8Array(32).fill(1);
    const result = contract.updateMetadata(1, "ipfs://new", newGenomicHash);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.tokenMetadata.get(1)).toEqual({ uri: "ipfs://new", genomicHash: newGenomicHash });
    const history = contract.getTokenHistory(1).value as HistoryEntry[];
    expect(history.length).toBe(2);
    expect(history[1].action).toBe("update-metadata");
  });

  it("rejects metadata update when frozen", () => {
    const genomicHash = new Uint8Array(32).fill(0);
    contract.mint("ST2RECIPIENT", "ipfs://old", genomicHash);
    contract.freezeMetadata();
    const newGenomicHash = new Uint8Array(32).fill(1);
    const result = contract.updateMetadata(1, "ipfs://new", newGenomicHash);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_METADATA_FROZEN);
  });

  it("batch mints successfully", () => {
    const recipients = ["ST2REC1", "ST3REC2"];
    const uris = ["ipfs://1", "ipfs://2"];
    const hashes = [new Uint8Array(32).fill(0), new Uint8Array(32).fill(1)];
    const result = contract.batchMint(recipients, uris, hashes);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(2);
    expect(contract.state.nextTokenId).toBe(3);
    expect(contract.state.tokenOwners.get(1)).toBe("ST2REC1");
    expect(contract.state.tokenOwners.get(2)).toBe("ST3REC2");
    expect(contract.nftMints.length).toBe(2);
  });

  it("sets token status successfully", () => {
    const genomicHash = new Uint8Array(32).fill(0);
    contract.mint("ST2RECIPIENT", "ipfs://example", genomicHash);
    const result = contract.setTokenStatus(1, false);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.tokenStatus.get(1)).toBe(false);
    const history = contract.getTokenHistory(1).value as HistoryEntry[];
    expect(history.length).toBe(2);
    expect(history[1].action).toBe("deactivate");
  });

  it("rejects set token status by unauthorized", () => {
    const genomicHash = new Uint8Array(32).fill(0);
    contract.mint("ST2RECIPIENT", "ipfs://example", genomicHash);
    contract.caller = "ST3UNAUTH";
    const result = contract.setTokenStatus(1, false);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("adds and removes authority successfully", () => {
    const resultAdd = contract.addAuthority("ST4AUTH");
    expect(resultAdd.ok).toBe(true);
    expect(contract.state.authorities.get("ST4AUTH")).toBe(true);
    const resultRemove = contract.removeAuthority("ST4AUTH");
    expect(resultRemove.ok).toBe(true);
    expect(contract.state.authorities.has("ST4AUTH")).toBe(false);
  });

  it("rejects add authority by non-owner", () => {
    contract.caller = "ST3UNAUTH";
    const result = contract.addAuthority("ST4AUTH");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("sets authority contract successfully", () => {
    const result = contract.setAuthorityContract("ST5CONTRACT");
    expect(result.ok).toBe(true);
    expect(contract.state.authorityContract).toBe("ST5CONTRACT");
  });

  it("rejects set authority contract when already set", () => {
    contract.setAuthorityContract("ST5CONTRACT");
    const result = contract.setAuthorityContract("ST6NEW");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_AUTHORITY_NOT_SET);
  });

  it("handles history limit correctly", () => {
    const genomicHash = new Uint8Array(32).fill(0);
    contract.mint("ST2RECIPIENT", "ipfs://example", genomicHash);
    for (let i = 0; i < 100; i++) {
      contract.blockHeight++;
      contract.updateMetadata(1, `ipfs://update${i}`, new Uint8Array(32).fill(i));
    }
    const history = contract.getTokenHistory(1).value as HistoryEntry[];
    expect(history.length).toBe(100);
    contract.updateMetadata(1, "ipfs://overflow", new Uint8Array(32).fill(0));
    expect(history.length).toBe(100);
  });

  it("rejects mint with invalid uri length", () => {
    const longUri = "a".repeat(257);
    const genomicHash = new Uint8Array(32).fill(0);
    const result = contract.mint("ST2RECIPIENT", longUri, genomicHash);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_METADATA_URI);
  });

  it("rejects mint with invalid hash length", () => {
    const invalidHash = new Uint8Array(31).fill(0);
    const result = contract.mint("ST2RECIPIENT", "ipfs://example", invalidHash);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_GENOMIC_HASH);
  });

  it("rejects mint beyond limit", () => {
    contract.state.nextTokenId = 1000000;
    const genomicHash = new Uint8Array(32).fill(0);
    const result = contract.mint("ST2RECIPIENT", "ipfs://example", genomicHash);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_MINT_LIMIT_EXCEEDED);
  });

  it("gets last token id correctly", () => {
    const result = contract.getLastTokenId();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);
    const genomicHash = new Uint8Array(32).fill(0);
    contract.mint("ST2RECIPIENT", "ipfs://example", genomicHash);
    const result2 = contract.getLastTokenId();
    expect(result2.value).toBe(1);
  });

  it("gets token uri correctly", () => {
    const genomicHash = new Uint8Array(32).fill(0);
    contract.mint("ST2RECIPIENT", "ipfs://example", genomicHash);
    const result = contract.getTokenUri(1);
    expect(result.ok).toBe(true);
    expect(result.value).toBe("ipfs://example");
    const resultNone = contract.getTokenUri(2);
    expect(resultNone.value).toBe(null);
  });

  it("gets owner correctly", () => {
    const genomicHash = new Uint8Array(32).fill(0);
    contract.mint("ST2RECIPIENT", "ipfs://example", genomicHash);
    const result = contract.getOwner(1);
    expect(result.ok).toBe(true);
    expect(result.value).toBe("ST2RECIPIENT");
  });

  it("gets genomic hash correctly", () => {
    const genomicHash = new Uint8Array(32).fill(0);
    contract.mint("ST2RECIPIENT", "ipfs://example", genomicHash);
    const result = contract.getGenomicHash(1);
    expect(result.ok).toBe(true);
    expect(result.value).toEqual(genomicHash);
  });

  it("checks authority correctly", () => {
    contract.addAuthority("ST4AUTH");
    const result = contract.isAuthority("ST4AUTH");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
  });
});