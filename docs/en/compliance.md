---
createdAt: '2026-11-27T08:07:40+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Chirp Compliance & Legal Notice (COMPLIANCE.md v1.0): project positioning and boundary, cryptography and export control, GDPR Article 25 alignment, special notice under PRC law, and general disclaimer."
---

# Compliance & Legal Notice (COMPLIANCE)

**Project: Chirp** · **Document Type: Compliance and Legal Notice** · **Version: 1.0** · **Last Updated: 2026-11-26**

::: info Companion Documents
This page corresponds to [`docs/COMPLIANCE.md`](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/COMPLIANCE.md) in the software repository and [`COMPLIANCE.md`](https://github.com/YouZiFeiLe/Chirp-Doc-Page/blob/main/COMPLIANCE.md) in this documentation repository ([简体中文版](/compliance)), and should be read together with [Privacy and distribution](/en/privacy), [`LICENSE` (AGPL-3.0-only)](https://github.com/YouZiFeiLe/Chirp/blob/main/LICENSE), and [`README.en.md`](https://github.com/YouZiFeiLe/Chirp-Doc-Page/blob/main/README.en.md). By using, copying, distributing, modifying, or deploying this project, you acknowledge that you have read and understood this document in its entirety. This document does not constitute legal advice.
:::

## 1. Project Positioning and Boundary {#operator}

Chirp is an **open-source project released for the purpose of technical sharing**. The author's publication of source code, technical documentation, and pre-compiled clients **does not constitute the operation, sale, or ongoing technical support of any communication service**. The author does not host or operate any publicly accessible Chirp server and **receives no revenue or consideration of any kind from this project**.

Any communication service created by a user through deploying Chirp is operated **solely by that user**, and all legal obligations and compliance responsibilities arising therefrom rest **exclusively with the deployer**, not with the project author.

## 2. Cryptography and Export Control {#distribution}

This project contains cryptographic software. Chirp is released in **publicly available source code form** and is intended to fall outside the scope of export-licensing requirements for cryptographic products under applicable frameworks, including the public-domain software exception of the Wassenaar Arrangement. **This notice is not legal advice.** Any person who downloads, uses, redistributes, or exports this software is solely responsible for determining and complying with the import and export laws of their jurisdiction. **The author has not filed any notification or license application with any export-control authority regarding this software**, and makes no commitment to do so in the future.

Under the U.S. Export Administration Regulations (EAR), publicly available encryption source code may qualify for the TSU exception (15 C.F.R. § 740.13) under certain conditions, but such qualification depends on the user completing any required notification. **The author does not undertake that obligation on behalf of any user.**

## 3. Data Protection by Design (GDPR Article 25 Alignment) {#dpia}

Chirp treats end-to-end encryption as a **foundational architectural element**, not an optional feature. Private keys and content keys are held locally by clients; the self-hosted server touches only ciphertext and stores no plaintext communication content. This architecture gives Chirp the **capacity to align** with the “data protection by design” principle under Article 25 of the GDPR.

**The author does not, however, represent that Chirp is “GDPR-compliant” as such.** GDPR compliance is the obligation of the **deployer acting as data controller or processor**. Before deploying Chirp in any context involving personal data of EU data subjects, the deployer should independently conduct a Data Protection Impact Assessment (DPIA) and determine the organizational and technical measures required for its specific operational configuration.

## 4. Special Notice under PRC Law {#prc}

**Commercial Cryptography Status.** This project discloses source code, technical documentation, and pre-compiled clients as open source **for non-profit purposes and does not offer commercial cryptography products or commercial cryptography services to any specific recipient**. The author holds no commercial cryptography license or qualification in connection with this project and makes no representation that this project constitutes a licensed commercial cryptography product. Any user who deploys Chirp in the PRC for any purpose requiring commercial cryptography licensing must independently obtain such qualification and bear compliance responsibility.

**No Technical Support or Subsequent Involvement.** The author **makes no commitment** to provide bug fixes, feature updates, deployment guidance, or issue resolution for any specific use case. The author **will not**, upon becoming aware that any particular party is using this project for illegal or criminal activity, continue to provide modifications, adaptations, maintenance, or any other form of assistance to that party.

**Prohibited Uses.** This project **shall not be used** for any activity that violates the laws and regulations of the People's Republic of China, including but not limited to: telecom or online fraud, dissemination of illegal content, circumvention of state regulatory measures, or unauthorized access to networks or systems. All legal consequences of any breach of these prohibitions rest solely with the user.

## 5. General Disclaimer {#support}

This project is provided “as is”, without warranty of any kind, express or implied, including but not limited to the warranties of merchantability, fitness for a particular purpose, and non-infringement. The author shall not be liable for any direct, indirect, incidental, special, or consequential damages arising from the use of or inability to use this project. Nothing in this document constitutes a representation of legal compliance in any jurisdiction.

---

::: tip Related Guides & Security Reporting
The text above is the formal Compliance & Legal Notice in full. For client data handling, open-source licensing, and official store distribution details, see [Privacy and distribution](/en/privacy) and [Security boundaries](/en/reference/security). To report a suspected vulnerability in Chirp or its default configuration, follow the [security policy](https://github.com/YouZiFeiLe/Chirp/blob/main/.github/SECURITY.md#english) and submit a [private GitHub security advisory](https://github.com/YouZiFeiLe/Chirp/security/advisories/new) (never include private keys, passwords, recovery files, full invite codes, or unredacted logs).
:::
