# Application-side backup encryption key custody

> **Planning only.** No age key pair, passphrase, recovery code, encrypted drive, Kubernetes Secret, Backblaze object or database backup is created by this document. Never place an encryption private key, password-manager export, removable-drive passphrase, account recovery code, bucket identifier, B2 credential, database URL, receiver detail, tracking value or label image in Git, chat, screenshots, terminal history or cloud notes.

## Decision

Future Siswa Pos staging PostgreSQL logical backups will use asymmetric application-side encryption with **age**.

The future backup Job receives only an age **public recipient**. The private recovery key uses a two-copy custody model:

1. one private entry in the project owner's secure password manager; and
2. one encrypted removable-drive copy stored separately from the K3s host and from the password-manager recovery material.

This creates separate recovery paths without placing a private decryption key in Backblaze B2, Kubernetes, GitHub, CI, the web application, the staging host or routine backup Jobs.

## Key roles

| Material | Permitted location | Prohibited location |
| --- | --- | --- |
| Age public recipient | Future dedicated backup Job configuration/Secret or ConfigMap; approved private change record | Need not be publicised in Git or chat; never substitute for access control |
| Age private recovery key | Password-manager secure item and separately encrypted removable drive | Kubernetes, Backblaze B2, GitHub, CI, `.env`, application container, staging host, email, screenshots |
| Removable-drive encryption passphrase | Password manager or another separately protected recovery process | Same removable drive, source repository, plaintext notes, shell history |
| B2 writer key | Dedicated runtime Secret only after future approval; temporary password-manager storage before injection | Restore environment, application Deployment, CI, source repository |
| B2 restore-reader key | Approved restore environment only | Routine backup Job, web application, CI, source repository |

The private age key and B2 restore-reader key must never be stored together in a routine Kubernetes workload.

## Future key-generation ceremony

Generate the age key pair only during a separately approved implementation change and only on a trusted administrator workstation. Do not generate it on the K3s server, in a container, through CI, or on a shared/public computer.

Before generation:

- [ ] Verify the age binary is obtained from an approved source and record its version/checksum privately.
- [ ] Open the password manager entry that will hold the recovery key; do not export the vault.
- [ ] Prepare an encrypted removable drive using an approved local encryption method. Use a unique passphrase distinct from the password-manager master password.
- [ ] Confirm a private physical storage location for the removable drive.
- [ ] Confirm that no screen-sharing, screenshot, clipboard-sync, terminal recording or cloud-sync folder can capture key material.

During generation:

```text
generate key pair locally
→ verify public recipient and private key are a matching pair using harmless fictional text
→ save private key in password manager
→ save second encrypted copy to removable drive
→ compare the two private copies without exposing either
→ record only the key label, generation date and custody confirmation privately
→ place public recipient into the future backup-Job configuration through an approved secret/config path
```

Never copy the private key into chat, browser forms, source code, a Kubernetes manifest, a terminal command line, or the B2 console.

## Local harmless verification — future approval required

Before any database or B2 operation, verify the key pair with a text file containing only an explicitly fictional sentence.

The verification must prove:

- the public recipient encrypts the fictional input;
- the private recovery key decrypts it successfully on the trusted workstation;
- the backup Job would receive no private key;
- the removable-drive copy can be accessed through the planned recovery process; and
- all temporary plaintext/ciphertext test files are securely removed after verification.

Do not use label photographs, raw OCR output, receiver details, tracking values, database data, access tokens or credentials as test input.

## Rotation, compromise and loss

### Routine rotation

Before the approved key-rotation interval, create a new recipient key pair and begin encrypting new backups to the new public recipient. Retain the old private recovery key until every backup encrypted to it has expired under the approved retention policy and restore evidence has been recorded.

### Suspected private-key compromise

1. Stop any restore operation that uses the affected key.
2. Create a new recipient key pair through an approved change.
3. Encrypt future backups with the new public recipient.
4. Assess which encrypted backup objects and restore-reader credentials may also have been exposed.
5. Do not delete old recovery material until retention and restore obligations have been met.
6. Record the incident privately without pasting key material into tickets or chat.

### Lost private key

If both private-key copies are unavailable, backups encrypted solely to that key cannot be recovered. Do not attempt to recreate the same key. Stop the release/migration process, record the loss privately, establish a new key pair, and reassess backup coverage before any new operational change.

## Restore boundary

The private key is used only by an authorised recovery operator in an approved, isolated restore process. The restore process must use a separately restricted B2 restore-reader credential and a disposable PostgreSQL target. It must never decrypt a backup inside the live Siswa Pos web Pod or database Pod.

The recovery operator records only non-sensitive evidence: date/time, key label, backup manifest checksum, dump/restore version, isolated target status and outcome. Do not record database rows, object identifiers, B2 credentials, recipient strings, private keys, client IPs or screenshots containing account material.

## Explicit non-goals

This document does not authorise:

- generating an age key pair;
- enabling/installing an encryption tool;
- creating/removing an encrypted removable-drive copy;
- creating a Kubernetes Secret or ConfigMap;
- adding a B2 key or recipient to a Job;
- uploading/downloading/decrypting an object;
- running a database backup, restore, migration, reset or seed; or
- changing Cloudflare, the Tunnel, Traefik or application routing.
