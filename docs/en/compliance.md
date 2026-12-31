---
createdAt: '2026-11-27T08:07:40+08:00'
updatedAt: '2027-01-01T02:19:59+08:00'
description: "What to tell members before inviting them, where to find Chirp’s software terms, and which questions to check before running a modified service or sharing installers."
---

# Compliance and use

**Ready to send your first invitation?** Tell members who runs the site, how to get in touch and how long logs and backups last. As the operator, you’re the person they’ll turn to for answers.

Read the [software repository’s notice](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/COMPLIANCE.md) and [license](https://github.com/YouZiFeiLe/Chirp/blob/main/LICENSE) in full before using, copying, distributing, modifying or deploying Chirp. This guide points to the relevant material. It offers no legal advice or finding of compliance for a deployment, region or distribution method.

| What you’re doing | Start here |
| --- | --- |
| Joining a friend’s site or managing your data | [Before joining](/en/privacy) · [Clear or delete](/en/privacy#delete) |
| Hosting a site for friends or colleagues | [Operator checklist](#operator) |
| Sharing a modified version | [Modified services and installers](#license) |
| Offering downloads in other regions | [Distribution checks](#distribution) |
| Asking about an app problem | [General feedback](/en/privacy#contact) |
| Reporting a suspected vulnerability in Chirp or its default configuration | [Private reports](#support) |

## Operator checklist {#operator}

1. **Who can see what?** Sites handle applications, nicknames, device details and room membership. Proxies and media services can also handle IP addresses, timing, traffic sizes and track information. List the providers and people who can read logs in your actual setup. [Follow the data](/en/reference/security#visibility)
2. **Which records do you need?** List the site database, proxy logs, monitoring data and backups separately. Record the purpose, retention period, deletion method and person responsible for each. Offline backups and copies saved by others need separate attention after account deletion. [Attachments and device logs](/en/privacy#retention) · [Records after deletion](/en/privacy#account)
3. **How can members reach you?** Provide a private channel that works when they can’t sign in. Decide how to confirm identity, handle data requests and deletion, and notify affected members. Never ask for a recovery password or private key.

Here’s a note you can adapt and send separately from the invitation. Replace the bracketed text with details you’ve confirmed.

> [Operator] runs this site. We keep connection logs for [duration] and backups for [duration]. To ask about your data, request deletion or report a lost device, contact [name and private channel]. This works even if you can’t sign in to Chirp.

Members who can sign in can [delete their own site account](/en/privacy#account). An administrator can ban an account. A ban leaves records in place. Explain the difference when responding to a deletion request.
### Encryption scope {#data}

Section 3 of the notice discusses ciphertext on the server. This applies to the end-to-end encrypted **room messages, voice content, files and file descriptions**. The site still handles the information listed above. The first Opus byte of an audio frame is visible. Admitted recipients can save copies. [Client privacy policy](https://github.com/YouZiFeiLe/Chirp/blob/main/PRIVACY.md#english)

### DPIA checks {#dpia}

Where the EU General Data Protection Regulation (GDPR) may apply, establish scope and roles first. Article 25 concerns data protection by design and by default. It covers early technical and organisational measures, minimising data and limiting access. The project makes no claim that deploying Chirp ensures GDPR compliance. [European Data Protection Board guidance on Article 25](https://www.edpb.europa.eu/documents/guidelines/guidelines-42019-on-article-25-data-protection-by-design-and-by-default_en)

The project notice recommends a data protection impact assessment (DPIA) before deployments involving the personal data of EU data subjects. For the legal test, check Article 35. Where processing is likely to pose a high risk to people’s rights and freedoms, the controller generally needs to assess the impact before processing. Check relevant supervisory authority lists and exceptions. [GDPR text](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/) · [European Commission guidance](https://commission.europa.eu/law/law-topic/data-protection/information-business-and-organisations/obligations_en)

## Modified software {#license}

Original code published as open source by the rights holders in the public repository uses [AGPL-3.0-only](https://github.com/YouZiFeiLe/Chirp/blob/main/LICENSE). Separately marked files and third-party components retain their own licenses.

- **People interact with your modified program over a network.** If your version supports that interaction, section 13 requires a prominent offer to all such users of free network access to the **Corresponding Source of your version**. For example, display the running version and a source download link where members will see them. A link to the upstream homepage alone leaves out your changes. [Section 13](https://github.com/YouZiFeiLe/Chirp/blob/main/LICENSE#L540)
- **You distribute an image or installer.** Check section 6 and other applicable terms to see how you can provide the matching source. Keep required license, copyright and third-party notices. Try finding the matching source from the package on a fresh device. [Section 6](https://github.com/YouZiFeiLe/Chirp/blob/main/LICENSE#L233) · [Build and check clients](/en/development/clients)
- **You plan to submit an app to a store.** The developer’s official Apple distribution arrangement has a defined scope. Contributors keep their copyrights. A patch does not automatically grant extra store distribution rights. [Official store distribution](/en/privacy#distribution)

The documentation repository has its own [license](https://github.com/YouZiFeiLe/Chirp-Doc-Page/blob/main/LICENSE), [readme](https://github.com/YouZiFeiLe/Chirp-Doc-Page/blob/main/README.en.md) and [version 1.0 notice](https://github.com/YouZiFeiLe/Chirp-Doc-Page/blob/main/COMPLIANCE.md). For the software, use the files linked at the start of this page.

## Distribution checks {#distribution}

List what you provide, the regions involved, the recipients and the intended uses. Consider source code, prebuilt apps, container images and hosted services separately. The notice says the author has filed no export-control notification or license application for this project and does not do so for users.

- **Where US Export Administration Regulations (EAR) apply**, the notice mentions TSU. Check the rule specifically addressing publicly available encryption source code too. 15 CFR 742.15(b) sets conditions for such source classified under ECCN 5D002. Its notification provision concerns “non-standard cryptography” as defined by the rules. This guide makes no classification of Chirp. [Encryption items](https://www.ecfr.gov/current/title-15/subtitle-B/chapter-VII/subchapter-C/part-742/section-742.15#p-742.15%28b%29) · [TSU](https://www.ecfr.gov/current/title-15/subtitle-B/chapter-VII/subchapter-C/part-740/section-740.13)
- **For activities in China**, check the rules for the actual product, service and use. The notice says the author holds no relevant commercial cryptography license or qualification for the project and makes no claim that Chirp is a licensed product. [Commercial Cryptography Regulations, in Chinese](https://www.mee.gov.cn/zcwj/gwywj/202305/t20230529_1031579.shtml)

The project notice prohibits uses that violate PRC laws and regulations, including telecom fraud, disseminating unlawful information, evading regulatory measures and unauthorised access to systems. The author says they will stop assisting parties known to be using the project unlawfully. Seek advice from a professional familiar with the relevant jurisdiction and activity when the conditions are unclear. [Read the full notice](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/COMPLIANCE.md)

## Incident reports {#support}

**For an incident on your site, contact its operator privately.** For a suspected vulnerability in the software or default configuration, follow the [security policy](https://github.com/YouZiFeiLe/Chirp/blob/main/.github/SECURITY.md#english) and [report privately](https://github.com/YouZiFeiLe/Chirp/security/advisories/new). Even in private reports, share only redacted excerpts. Never submit real connection codes, pairing codes, session tokens, recovery files, passwords, private keys or raw logs.

The author shares the project for technical purposes and states that they operate no public Chirp service and receive no income or consideration from the project. The software comes as is, with no promise of ongoing support, deadlines for fixes or patches for older versions. Maintainers prioritise issues affecting the latest stable release or `main` and accept reports about older versions. For warranty and liability terms, read [sections 4 and 5 of the notice](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/COMPLIANCE.md).
