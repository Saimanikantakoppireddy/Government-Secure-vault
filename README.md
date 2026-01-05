# 🔐 Authorization-Governed Vault System

Controlled Asset Withdrawals with Explicit On-Chain Authorization.

## Overview

This project implements a secure, authorization-governed vault system designed to control asset withdrawals through an explicit, verifiable permission flow.

The core idea is simple but powerful: **asset custody and permission validation are deliberately separated into two independent smart contracts.**

This separation mirrors how real-world decentralized protocols reduce risk, clarify trust boundaries, and prevent unintended side effects during execution.

## Architecture

The system consists of two on-chain components:

1.  **SecureVault (Asset Custody)**
    *   Holds native blockchain currency (ETH).
    *   Accepts deposits from any address.
    *   Executes withdrawals **only** after authorization approval.
    *   Does not perform signature verification itself.

2.  **AuthorizationManager (Permission Authority)**
    *   Verifies off-chain generated authorizations.
    *   Validates cryptographic signatures.
    *   Enforces strict one-time usage (replay protection).
    *   Acts as the sole source of truth for withdrawal permissions.

```mermaid
graph TD
    Signer[Off-chain Signer] -->|Sign Authorization| User
    User -->|Submit Authorization| Vault[SecureVault]
    Vault -->|Verify| Auth[AuthorizationManager]
    Auth -->|Return Result| Vault
    Vault -->|Transfer ETH| Recipient
```

## Security Invariants

*   **Replay Protection:** Each authorization can be consumed exactly once.
*   **Trust Separation:** The Vault trusts the Manager; the Manager trusts the Signer.
*   **Deterministic:** All state transitions are deterministic and reversible on failure.

## Installation

```bash
npm install
```

## Testing

Run the test suite to verify the contracts:

```bash
npx hardhat test
```

## Deployment

To deploy contracts to a local hardhat network:

```bash
npx hardhat run scripts/deploy.js
```

## Local Development (Docker)

You can run the entire system locally using Docker:

```bash
docker-compose up --build
```


