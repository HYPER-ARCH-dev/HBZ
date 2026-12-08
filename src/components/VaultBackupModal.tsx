import React, { useState, useEffect, useRef } from 'react';
import { HBZIcon } from './icons';
import { HBZWithLogo, OctagonalMotif, QuantumChamber, QuantumStatusIndicator } from './QuantumUI';
import { generateBrandedQrDataUrl } from '../utils/qrWithLogo';
import {
  loadAllCommitments,
  exportCommitmentsJson,
  importCommitmentsJson,
  encryptVaultData,
  decryptVaultData,
  isEncryptedBackup,
  formatCommitmentCliCommand,
} from '../utils/crypto';
import { StoredCommitment } from '../types/protocol';
import { useWallet } from '../context/WalletContext';

interface VaultBackupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function VaultBackupModal({ isOpen, onClose }: VaultBackupModalProps) {
  const { contractAddress } = useWallet();

  const [activeTab, setActiveTab] = useState<'view' | 'restore'>('view');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Encryption export settings
  const [useEncryption, setUseEncryption] = useState<boolean>(true);
  const [exportPassword, setExportPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportError, setExportError] = useState<string | null>(null);

  // Import / Restore settings
  const [importText, setImportText] = useState<string>('');
  const [importPassword, setImportPassword] = useState<string>('');
  const [isEncryptedFile, setIsEncryptedFile] = useState<boolean>(false);
  const [importStatus, setImportStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // QR Code inspect modal
  const [qrCommitment, setQrCommitment] = useState<StoredCommitment | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  // Show/hide secret salt for individual cards
  const [visibleSalts, setVisibleSalts] = useState<Record<string, boolean>>({});

  const commitments = loadAllCommitments();

  // Reset states on modal close/open
  useEffect(() => {
    if (isOpen) {
      setImportStatus(null);
      setExportError(null);
      setExportPassword('');
      setConfirmPassword('');
    }
  }, [isOpen]);

  // Generate QR code when a commitment is selected for QR inspection
  useEffect(() => {
    if (!qrCommitment) {
      setQrDataUrl(null);
      return;
    }

    let cancelled = false;
    const cleanSalt = qrCommitment.salt.replace(/^0x/i, '').toUpperCase();
    const cleanMiner = qrCommitment.minerAddress.replace(/^0x/i, '').toUpperCase();
    const payload = `HBZ1:${qrCommitment.chainId}:${qrCommitment.epochId}:${qrCommitment.predictedPriceUsd}:${cleanSalt}:${cleanMiner}`;

    generateBrandedQrDataUrl(payload, {
      size: 640,
      margin: 2,
      darkColor: '#050914',
      lightColor: '#32DDED',
      errorCorrectionLevel: 'Q',
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch((err) => {
        console.error('Failed to generate QR', err);
        if (!cancelled) setQrDataUrl(null);
      });

    return () => {
      cancelled = true;
    };
  }, [qrCommitment]);

  // Detect encryption on pasted or uploaded text
  useEffect(() => {
    if (importText.trim()) {
      setIsEncryptedFile(isEncryptedBackup(importText));
    } else {
      setIsEncryptedFile(false);
    }
  }, [importText]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (qrCommitment) {
          setQrCommitment(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, qrCommitment, onClose]);

  if (!isOpen) return null;

  const toggleSaltVisibility = (id: string) => {
    setVisibleSalts((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Perform encrypted or plaintext export
  const handleDownloadBackup = async () => {
    setExportError(null);

    if (useEncryption) {
      if (!exportPassword || exportPassword.length < 6) {
        setExportError('Encryption password must be at least 6 characters long.');
        return;
      }
      if (exportPassword !== confirmPassword) {
        setExportError('Encryption passwords do not match.');
        return;
      }
    }

    setIsExporting(true);
    try {
      const rawJson = exportCommitmentsJson();
      let outputContent = rawJson;
      let filename = `hbz-commitments-backup-${Date.now()}.json`;

      if (useEncryption) {
        outputContent = await encryptVaultData(rawJson, exportPassword);
        filename = `hbz-encrypted-vault-${Date.now()}.json`;
      }

      const blob = new Blob([outputContent], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);

      setExportPassword('');
      setConfirmPassword('');
      setCopiedId('exported');
      setTimeout(() => setCopiedId(null), 2500);
    } catch (err: any) {
      setExportError(err?.message || 'Export encryption failed.');
    } finally {
      setIsExporting(false);
    }
  };

  // File upload reader
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setImportText(text || '');
      setImportStatus(null);
    };
    reader.readAsText(file);
  };

  // Submit restore
  const handleRestoreSubmit = async () => {
    if (!importText.trim()) {
      setImportStatus({ type: 'error', message: 'Please provide backup JSON text or upload a file.' });
      return;
    }

    setIsImporting(true);
    setImportStatus(null);

    try {
      let plaintextJson = importText;

      // If encrypted, decrypt first
      if (isEncryptedFile) {
        if (!importPassword) {
          setImportStatus({ type: 'error', message: 'This backup is password-protected. Please enter the decryption passphrase.' });
          setIsImporting(false);
          return;
        }

        plaintextJson = await decryptVaultData(importText, importPassword);
      }

      const result = importCommitmentsJson(plaintextJson, contractAddress ?? undefined);
      if (result.error) {
        setImportStatus({ type: 'error', message: result.error });
      } else {
        setImportStatus({
          type: 'success',
          message: `Restoration complete! Successfully merged ${result.imported} commitment secret(s) into your vault.`,
        });
        setImportText('');
        setImportPassword('');
      }
    } catch (err: any) {
      setImportStatus({
        type: 'error',
        message: err?.message || 'Decryption failed. Please verify your password.',
      });
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cryptographic Salt Vault"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-4"
    >
      <div className="relative w-full max-w-2xl quantum-vault-surface rounded-2xl p-4 sm:p-6 text-[#F1F5FF] max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start sm:items-center justify-between gap-2 pb-3 sm:pb-4 border-b border-subtle shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <OctagonalMotif size={16} variant="cyan" />
            <HBZIcon name="vault" size={22} className="text-[#32DDED] shrink-0" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-heading font-bold text-base sm:text-lg text-[#F1F5FF]">
                  Cryptographic Salt Vault
                </h3>
                <QuantumStatusIndicator kind="SECURED" label="AES-256-GCM · PBKDF2 100K" className="text-[10px]" />
              </div>
              <p className="text-xs text-[#8D9BB3]">
                Local client-side key repository · Commit-Reveal front-running protection
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Cryptographic Salt Vault"
            className="p-2 rounded-lg text-[#8D9BB3] hover:text-[#F1F5FF] hover:bg-white/5 transition-colors shrink-0"
          >
            <HBZIcon name="close" size={20} />
          </button>
        </div>

        {/* Security Guarantee Notice */}
        <QuantumChamber className="my-3 p-3 border-[#34D399]/30 flex items-start gap-2.5 text-xs text-[#8D9BB3] shrink-0">
          <HBZIcon name="shield-check" size={20} className="text-[#34D399] mt-0.5 shrink-0" />
          <div className="space-y-0.5">
            <strong className="text-[#34D399] block font-semibold">
              Zero-Server Guarantee &amp; Client-Side Isolation
            </strong>
            <p className="leading-relaxed">
              Your predicted prices, 32-byte salts, and commitment keys reside strictly in your browser. Use encrypted backup or QR transfer to migrate across devices.
            </p>
          </div>
        </QuantumChamber>

        {/* Tab switcher */}
        <div className="flex flex-wrap items-center gap-2 mb-3 border-b border-subtle pb-2 shrink-0">
          <button
            onClick={() => setActiveTab('view')}
            className={`px-3 py-2 min-h-[38px] text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
              activeTab === 'view'
                ? 'bg-[#32DDED]/15 text-[#32DDED] border border-[#32DDED]/30'
                : 'text-[#8D9BB3] hover:text-[#F1F5FF]'
            }`}
          >
            <HBZIcon name="vault" size={14} active={activeTab === 'view'} />
            Stored Commitments ({commitments.length})
          </button>
          <button
            onClick={() => setActiveTab('restore')}
            className={`px-3 py-2 min-h-[38px] text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
              activeTab === 'restore'
                ? 'bg-[#32DDED]/15 text-[#32DDED] border border-[#32DDED]/30'
                : 'text-[#8D9BB3] hover:text-[#F1F5FF]'
            }`}
          >
            <HBZIcon name="upload" size={14} active={activeTab === 'restore'} />
            Restore &amp; Decrypt Backup
          </button>
        </div>

        {/* Main Content Body */}
        <div className="flex-1 overflow-y-auto pr-1">
          {activeTab === 'view' ? (
            <div className="space-y-4">
              {commitments.length === 0 ? (
                <div className="text-center py-10 text-xs text-[#8D9BB3] space-y-2">
                  <HBZIcon name="file-text" size={32} className="text-[#8D9BB3]/50 mx-auto" />
                  <p>No active commitments recorded in this browser yet.</p>
                  <p className="text-[11px] text-[#8D9BB3]/70">
                    When you commit a prediction in the Prediction Mining view, your secret salt and hash will be safeguarded here automatically.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {commitments.map((c, i) => {
                    const cardId = `${c.chainId || 8453}_${(c.contractAddress || '').toLowerCase()}_${c.epochId}_${c.minerAddress}`;
                    const isSaltShown = !!visibleSalts[cardId];

                    return (
                      <QuantumChamber
                        key={i}
                        className="p-3.5 text-xs space-y-2.5 transition-colors hover:border-[#32DDED]/30"
                      >
                        {/* Top row */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 font-mono-num">
                            <span className="font-bold text-[#32DDED]">Epoch #{c.epochId}</span>
                            <span className="text-[#8D9BB3] text-[10px]">· Chain {c.chainId || 8453}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <QuantumStatusIndicator
                              kind={c.revealed ? 'ON-CHAIN' : 'PENDING'}
                              label={c.revealed ? 'REVEALED' : 'PENDING REVEAL'}
                              className="text-[10px]"
                            />
                            <span className="text-[#8D9BB3] text-[10px] font-mono-num">
                              {new Date(c.createdAt).toLocaleDateString()} {new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>

                        {/* Middle stats */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#8D9BB3] bg-[#0B1221] p-2.5 rounded-lg border border-white/[0.06]">
                          <div>
                            <span className="text-[10px] block">PREDICTED PRICE:</span>
                            <span className="text-[#F1F5FF] font-mono-num font-semibold text-sm">
                              ${c.predictedPriceUsd} USD
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] block">LOCKED STAKE:</span>
                            <span className="text-[#F1F5FF] font-mono-num font-semibold text-sm inline-flex items-center gap-1.5">
                              <span>{c.stakeAmount ? (Number(BigInt(c.stakeAmount)) / 1e18).toLocaleString() : '1,000'}</span>
                              <HBZWithLogo size="2xs" energized textClassName="text-xs font-semibold text-[#32DDED]" />
                            </span>
                          </div>
                        </div>

                        {/* Secret Salt Bar */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10px] text-[#8D9BB3]">
                            <span className="flex items-center gap-1">
                              <HBZIcon name="vault" size={12} className="text-[#6F85FF]" />
                              32-BYTE SECRET SALT:
                            </span>
                            <button
                              onClick={() => toggleSaltVisibility(cardId)}
                              className="text-[#6F85FF] hover:underline flex items-center gap-1"
                            >
                              <HBZIcon name={isSaltShown ? 'eye-off' : 'eye'} size={12} />
                              {isSaltShown ? 'Hide' : 'Reveal'}
                            </button>
                          </div>
                          <div className="p-2 bg-[#050914] border border-subtle rounded-lg font-mono-num text-[11px] text-[#6F85FF] break-all select-all flex items-center justify-between gap-2">
                            <span className="min-w-0">
                              {isSaltShown
                                ? c.salt
                                : `${c.salt.slice(0, 10)}••••••••••••••••••••${c.salt.slice(-6)}`}
                            </span>
                            <button
                              onClick={() => handleCopyText(c.salt, `salt_${cardId}`)}
                              className="text-[#8D9BB3] hover:text-[#32DDED] p-1 shrink-0"
                              title="Copy Salt"
                            >
                              {copiedId === `salt_${cardId}` ? (
                                <HBZIcon name="check" size={14} className="text-[#34D399]" />
                              ) : (
                                <HBZIcon name="copy" size={14} />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Actions for this individual commitment */}
                        <div className="flex flex-wrap items-center justify-end gap-2 pt-1.5 border-t border-subtle/50 text-[11px]">
                          <button
                            onClick={() => setQrCommitment(c)}
                            className="px-2.5 py-1.5 min-h-[34px] bg-[#0B1221] hover:bg-[#32DDED]/10 text-[#32DDED] border border-subtle hover:border-[#32DDED]/40 rounded-lg flex items-center gap-1.5 transition-colors"
                          >
                            <HBZIcon name="qr-code" size={12} />
                            QR Device Transfer
                          </button>
                          <button
                            onClick={() =>
                              handleCopyText(
                                formatCommitmentCliCommand(c, c.contractAddress || contractAddress || '0x...'),
                                `cli_${cardId}`
                              )
                            }
                            className="px-2.5 py-1.5 min-h-[34px] bg-[#0B1221] hover:bg-white/5 text-[#8D9BB3] hover:text-[#F1F5FF] border border-subtle rounded-lg flex items-center gap-1.5 transition-colors"
                          >
                            <HBZIcon name="terminal" size={12} />
                            {copiedId === `cli_${cardId}` ? 'CLI Copied' : 'Copy CLI Reveal'}
                          </button>
                        </div>
                      </QuantumChamber>
                    );
                  })}
                </div>
              )}

              {/* Bulk Export & Encryption Engine */}
              {commitments.length > 0 && (
                <QuantumChamber className="mt-4 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <HBZIcon name="lock" size={16} className="text-[#32DDED]" />
                      <span className="font-semibold text-xs text-[#F1F5FF]">
                        Encrypted Keyfile Export
                      </span>
                    </div>
                    <label className="flex items-center gap-2 text-xs text-[#8D9BB3] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useEncryption}
                        onChange={(e) => setUseEncryption(e.target.checked)}
                        className="rounded border-subtle text-[#32DDED] focus:ring-0 cursor-pointer"
                      />
                      <span>Encrypt with Password</span>
                    </label>
                  </div>

                  {useEncryption ? (
                    <div className="space-y-2 pt-1">
                      <p className="text-[11px] text-[#8D9BB3]">
                        Vault payload will be secured using <strong>PBKDF2 (100,000 rounds) + AES-GCM 256-bit</strong>. Keep your passphrase safe; without it, exported keys cannot be decrypted.
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="password"
                          value={exportPassword}
                          onChange={(e) => setExportPassword(e.target.value)}
                          placeholder="Passphrase (min 6 chars)"
                          className="quantum-input-field rounded-lg px-3 py-2 text-xs"
                        />
                        <input
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Confirm passphrase"
                          className="quantum-input-field rounded-lg px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="p-2.5 bg-[#FBBF24]/10 border border-[#FBBF24]/30 rounded-lg text-[11px] text-[#FBBF24] flex items-center gap-2">
                      <HBZIcon name="alert-circle" size={14} />
                      <span>Warning: Exporting unencrypted JSON leaves raw salts visible in plaintext.</span>
                    </div>
                  )}

                  {exportError && (
                    <div className="p-2.5 bg-[#FB7185]/15 border border-[#FB7185]/30 rounded-lg text-xs text-[#FB7185]">
                      {exportError}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      onClick={handleDownloadBackup}
                      disabled={isExporting}
                      className="px-4 py-2 min-h-[40px] text-xs font-semibold bg-[#32DDED] hover:bg-[#4BE0F0] text-[#050914] rounded-xl flex items-center gap-2 transition-colors disabled:opacity-50"
                    >
                      <HBZIcon name={useEncryption ? 'lock' : 'download'} size={14} />
                      {isExporting
                        ? 'Encrypting & Packaging...'
                        : copiedId === 'exported'
                        ? 'Backup Downloaded!'
                        : useEncryption
                        ? 'Download Encrypted Vault (.json)'
                        : 'Download Plain JSON (.json)'}
                    </button>
                  </div>
                </QuantumChamber>
              )}
            </div>
          ) : (
            /* Tab: Restore & Decrypt */
            <div className="space-y-4">
              <QuantumChamber className="p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs text-[#F1F5FF] font-semibold">
                  <span>Restore from File or Paste JSON</span>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="text-[#32DDED] hover:underline flex items-center gap-1 text-[11px]"
                  >
                    <HBZIcon name="upload" size={12} />
                    Select .json File
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>
                <textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="Paste your backup JSON, encrypted vault string, or scanned HBZ1 QR key here..."
                  rows={6}
                  className="w-full quantum-input-field rounded-xl p-3 text-xs font-mono-num"
                />
              </QuantumChamber>

              {/* Password prompt if payload is encrypted */}
              {isEncryptedFile && (
                <QuantumChamber className="p-3.5 border-[#32DDED]/40 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#32DDED]">
                    <HBZIcon name="lock" size={16} />
                    <span>Password-Protected Vault Detected</span>
                  </div>
                  <p className="text-[11px] text-[#8D9BB3]">
                    This file is encrypted with AES-GCM 256. Enter the password chosen at export time to decrypt your commitment keys.
                  </p>
                  <input
                    type="password"
                    value={importPassword}
                    onChange={(e) => setImportPassword(e.target.value)}
                    placeholder="Enter decryption password"
                    className="w-full quantum-input-field rounded-lg px-3 py-2 text-xs"
                  />
                </QuantumChamber>
              )}

              {/* Status Message */}
              {importStatus && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                    importStatus.type === 'success'
                      ? 'bg-[#34D399]/15 border-[#34D399]/30 text-[#34D399]'
                      : 'bg-[#FB7185]/15 border-[#FB7185]/30 text-[#FB7185]'
                  }`}
                >
                  <HBZIcon name={importStatus.type === 'success' ? 'check' : 'alert-circle'} size={16} />
                  <span>{importStatus.message}</span>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  onClick={handleRestoreSubmit}
                  disabled={isImporting || !importText.trim()}
                  className="px-5 py-2.5 min-h-[42px] text-xs font-semibold bg-[#32DDED] hover:bg-[#4BE0F0] text-[#050914] rounded-xl flex items-center gap-2 transition-colors disabled:opacity-50"
                >
                  <HBZIcon name={isEncryptedFile ? 'unlock' : 'upload'} size={14} />
                  {isImporting
                    ? 'Decrypting & Merging...'
                    : isEncryptedFile
                    ? 'Decrypt & Restore Vault'
                    : 'Restore Commitments'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Individual Commitment QR Modal */}
        {qrCommitment && qrDataUrl && (
          <div className="absolute inset-0 z-20 bg-black/95 backdrop-blur-md rounded-2xl p-4 sm:p-6 flex flex-col items-center justify-center text-center overflow-y-auto">
            <button
              onClick={() => setQrCommitment(null)}
              aria-label="Close Commitment QR Overlay"
              className="absolute top-3 right-3 sm:top-4 sm:right-4 p-2 rounded-lg text-[#8D9BB3] hover:text-[#F1F5FF] hover:bg-white/5"
            >
              <HBZIcon name="close" size={20} />
            </button>

            <div className="p-2.5 sm:p-3 bg-white rounded-2xl shadow-2xl mb-3 sm:mb-4 mt-4">
              <img
                src={qrDataUrl}
                alt="Commitment QR Code"
                className="w-40 h-40 sm:w-56 sm:h-56 rounded-lg"
              />
            </div>

            <h4 className="font-heading font-bold text-base text-[#F1F5FF]">
              Epoch #{qrCommitment.epochId} Commitment Key
            </h4>
            <p className="text-xs text-[#8D9BB3] max-w-sm mt-1">
              Scan with your mobile camera or companion dApp to transfer this prediction and secret salt across devices for reveal.
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <span className="text-[11px] font-mono-num text-[#32DDED]">
                Predicted: ${qrCommitment.predictedPriceUsd} USD
              </span>
              <span className="text-[#8D9BB3]">·</span>
              <span className="text-[11px] font-mono-num text-[#6F85FF]">
                Salt: {qrCommitment.salt.slice(0, 10)}...{qrCommitment.salt.slice(-6)}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <a
                href={qrDataUrl}
                download={`hbz-epoch-${qrCommitment.epochId}-qr.png`}
                className="px-4 py-2 min-h-[40px] text-xs font-semibold bg-[#32DDED] hover:bg-[#4BE0F0] text-[#050914] rounded-xl flex items-center gap-2 transition-colors"
              >
                <HBZIcon name="download" size={14} />
                Download QR Image (PNG)
              </a>
              <button
                onClick={() => setQrCommitment(null)}
                className="px-4 py-2 min-h-[40px] text-xs font-medium bg-[#0B1221] border border-subtle hover:border-[#32DDED]/40 rounded-xl text-[#F1F5FF]"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
