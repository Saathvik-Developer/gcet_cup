# Word receipt template contract

- Reference: `C:\Users\LENOVO\Downloads\GCET_CUP_2027_Receipt_Template.docx`
- Page system: one A4 portrait page, 8.27 × 11.69 inches; margins 0.55 / 0.55 / 0.48 / 0.45 inches.
- Structure: college header; participant information; billing summary; payment details; event details; issued-by and verification sections; support footer.
- Field map: `{receipt_no}` → unique invoice number; `{registration_id}` → booking reference; `{issue_date}` → approval issue date; sport, participant, billing, payment, event, issuer, and verification fields map from the approved booking and receipt record.
- Integrity: preserve a server-side HMAC integrity hash, unguessable verification code, and QR verification URL. The tiger watermark is retained as low-opacity repeating artwork.
- Fidelity gate: render generated PDF and visually inspect every section, watermark, QR placement, field truncation, and footer legibility.
