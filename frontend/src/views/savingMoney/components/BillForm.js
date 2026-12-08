import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Typography,
  Box,
  FormControlLabel,
  Checkbox,
  Select,
  MenuItem,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  IconButton,
  Chip,
  Divider,
  CircularProgress,
} from '@mui/material';
import { Close as CloseIcon, Delete as DeleteIcon, Visibility as VisibilityIcon, Refresh as RefreshIcon, Undo as UndoIcon } from '@mui/icons-material';
import { DatePicker, LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { esES as pickersEs } from '@mui/x-date-pickers/locales';
import { es as dateFnsEs } from 'date-fns/locale';
import FileDropzone from './DragAndDropBillsComponent';
import {
  createBillByUserId,
  update,
  uploadDocumentToBill,
  getDocumentsByBillId,
  deleteDocument,
  replaceDocument,
  openDocumentInNewTab,
} from '../../../services/billsServices';
import { getLanguage, getLocale, t } from 'src/i18n';

const BillForm = ({ isOpen, onClose, onSave, data, items, title, user }) => {
  const isNewBill = !data || !data.id;
  const [file, setFile] = useState(null);
  const [documentAction, setDocumentAction] = useState(null);
  const [pendingDeletes, setPendingDeletes] = useState(new Set());
  const [existingDocuments, setExistingDocuments] = useState([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [dateValue, setDateValue] = useState(isNewBill ? new Date() : data.billDate);
  const [useExistingValue, setUseExistingValue] = useState(false);
  const [selectedExistingBill, setSelectedExistingBill] = useState('');

  const handleUseExistingValueChange = (event) => {
    setUseExistingValue(event.target.checked);
    if (!event.target.checked) {
      updateFormData();
      setSelectedExistingBill('');
    }
  };

  const handleExistingBillChange = (event) => {
    const selectedBillName = event.target.value;
    setSelectedExistingBill(selectedBillName);
  
    const selectedBillDetails = items.find((bill) => bill.name === selectedBillName);
  
    if (selectedBillDetails != null) {
      const billDate = new Date(selectedBillDetails.billDate);
      setFormData({
        ...initialFormData,
        billDate: billDate,
        name: selectedBillDetails.name || "",
        amount: selectedBillDetails.amount || 0,
        totalDebt: selectedBillDetails.totalDebt || 0,
        actualDebt: selectedBillDetails.actualDebt || 0,
        totalBalance: selectedBillDetails.totalBalance || 0,
        remainingAmount: selectedBillDetails.remainingAmount || 0,
      });
    } else {
      setDateValue(new Date()); 
      setFormData(initialFormData);
    }
  };

  const initialFormData = {
    billDate: isNewBill ? new Date() : data.billDate,
    name: '',
    amount: 0,
    totalDebt: 0,
    actualDebt: 0,
    totalBalance: 0,
    remainingAmount: 0,
  };

  const [formData, setFormData] = useState(initialFormData);

  const updateFormData = () => {
    if (isNewBill) {
      setFormData(initialFormData);
    } else {
      setFormData({
        billDate: dateValue,
        name: data.name || '',
        amount: data.amount || 0,
        totalDebt: data.totalDebt || 0,
        actualDebt: data.actualDebt || 0,
        totalBalance: data.totalBalance || 0,
        remainingAmount: data.remainingAmount || 0,
      });
    }
  };

  useEffect(() => {
    updateFormData();
  }, [data]);

  // Fetch existing documents whenever an existing bill is opened
  useEffect(() => {
    if (!isNewBill && isOpen && data?.id) {
      setDocsLoading(true);
      getDocumentsByBillId(data.id)
        .then((res) => setExistingDocuments(Array.isArray(res?.data) ? res.data : []))
        .catch(() => setExistingDocuments([]))
        .finally(() => setDocsLoading(false));
    } else {
      setExistingDocuments([]);
    }
    // Reset ALL pending document changes whenever the dialog opens/closes or bill changes
    setFile(null);
    setDocumentAction(null);
    setPendingDeletes(new Set());
  }, [isOpen, data?.id]);

  const handleDateChange = (date) => {
    setDateValue(date);
    setFormData((prevData) => ({ ...prevData, billDate: date }));
  };

  const handleNumericChange = (e, field) => {
    const value = e.target.value.replace(/[^0-9.]/g, '');
    setFormData((prevData) => ({ ...prevData, [field]: formatNumber(value) }));
  };

  const formatNumber = (value) => {
    if (value.trim() === '') {
      return value;
    }
    const cleanedValue = value.replace(/,/g, '');
    const floatValue = parseFloat(cleanedValue);
    return !isNaN(floatValue) ? floatValue.toLocaleString('en-US') : value;
  };

  const removeFormatFromFormFields = (formValues) => {
    const numericFields = [
      'amount',
      'totalDebt',
      'actualDebt',
      'totalBalance',
      'remainingAmount',
    ];

    const unformattedFormValues = { ...formValues };

    numericFields.forEach((field) => {
      if (unformattedFormValues[field] !== undefined) {
        // Strip thousand-separator commas then coerce to a real Number so the
        // API receives 11212 instead of the string "11,212" or "11212".
        const cleaned = String(unformattedFormValues[field]).replace(/,/g, '');
        const parsed = parseFloat(cleaned);
        unformattedFormValues[field] = isNaN(parsed) ? 0 : parsed;
      }
    });

    return unformattedFormValues;
  };

  const handleSaveClick = async () => {
    try {
      const unformattedFormData = removeFormatFromFormFields({
        ...formData,
        billDate: dateValue,
      });

      let savedBill;
      if (isNewBill) {
        savedBill = await createBillByUserId(user, unformattedFormData);
      } else {
        const updatedDataWithId = { id: data.id, ...unformattedFormData };
        await update(updatedDataWithId);
        savedBill = updatedDataWithId;
      }

      // Commit staged deletes
      for (const docId of pendingDeletes) {
        await deleteDocument(savedBill.id, docId);
      }

      // Upload or replace the document after the bill is persisted
      if (file && savedBill?.id) {
        if (documentAction?.type === 'replace' && documentAction?.docId) {
          await replaceDocument(savedBill.id, documentAction.docId, file);
        } else {
          await uploadDocumentToBill(savedBill.id, file);
        }
      }

      setFile(null);
      setDocumentAction(null);
      setPendingDeletes(new Set());
      onSave(savedBill);
      onClose();
    } catch (error) {
      console.error('Error al guardar:', error);
    }
  };

  // Stage a delete — does NOT call the API yet. Toggling again undoes the staging.
  const handleDeleteDocument = (docId) => {
    setPendingDeletes((prev) => {
      const next = new Set(prev);
      if (next.has(docId)) {
        next.delete(docId); // undo staging
      } else {
        next.add(docId);    // stage for deletion
        // If this doc was staged for replace, cancel that too
        if (documentAction?.type === 'replace' && documentAction?.docId === docId) {
          setDocumentAction(null);
          setFile(null);
        }
      }
      return next;
    });
  };

  const handleReplaceDocument = (docId) => {
    setDocumentAction({ type: 'replace', docId });
  };

  return (
    <Dialog open={isOpen} onClose={onClose} sx={{ minWidth: '1000px' }}>
      <DialogTitle>
        <Box sx={{ display: 'flex', mb: 2 }}>
          <Typography variant="h6" fontWeight={600} sx={{ textAlign: 'left' }}>
            {title}
          </Typography>
          <Button style={{ position: 'absolute', right: '8px', top: '8px' }} onClick={onClose} aria-label={t('common.close')}>
            <CloseIcon />
          </Button>
        </Box>
      </DialogTitle>
      <DialogContent sx={{ mt: 2 }}>
        <LocalizationProvider
          dateAdapter={AdapterDateFns}
          adapterLocale={getLanguage() === 'es' ? dateFnsEs : undefined}
          localeText={getLanguage() === 'es' ? pickersEs.components.MuiLocalizationProvider.defaultProps.localeText : undefined}
        >
          <DatePicker
            label={t('billForm.date')}
            value={dateValue}
            onChange={handleDateChange}
            renderInput={(params) => <TextField fullWidth sx={{ mb: 2 }} {...params} />}
          />
        </LocalizationProvider>
        <TextField
          label={t('billForm.name')}
          fullWidth
          multiline
          value={formData.name}
          onChange={(e) => setFormData((prevData) => ({ ...prevData, name: e.target.value }))}
          sx={{ mb: 2 }}
        />
        <TextField
          label={t('billForm.amount')}
          fullWidth
          type="text"
          value={formData.amount}
          onChange={(e) => handleNumericChange(e, 'amount')}
          onFocus={() => {
            if (formData.amount === 0) {
              setFormData((prevData) => ({ ...prevData, amount: '' }));
            }
          }}
          onBlur={() => {
            if (formData.amount === '') {
              setFormData((prevData) => ({ ...prevData, amount: 0 }));
            }
          }}
          sx={{ mb: 2 }}
        />
        <TextField
          //TODO: REVISAR EL CALCULO YA QUE NO SE ESTA RE CALCULANDO CUANDO SE GUARDA PARA EL SIGUIENTE MES.
          label={t('billForm.totalDebt')}
          fullWidth
          type="text"
          value={formData.totalDebt}
          onChange={(e) => handleNumericChange(e, 'totalDebt')}
          onFocus={() => {
            if (formData.totalDebt === 0) {
              setFormData((prevData) => ({ ...prevData, totalDebt: '' }));
            }
          }}
          onBlur={() => {
            if (formData.totalDebt === '') {
              setFormData((prevData) => ({ ...prevData, totalDebt: 0 }));
            }
          }}
          sx={{ mb: 2 }}
        />
        <TextField
          label={t('billForm.actualDebt')}
          disabled
          type="text"
          value={formData.actualDebt}
          onChange={(e) => handleNumericChange(e, 'actualDebt')}
          onFocus={() => {
            if (formData.actualDebt === 0) {
              setFormData((prevData) => ({ ...prevData, actualDebt: '' }));
            }
          }}
          onBlur={() => {
            if (formData.actualDebt === '') {
              setFormData((prevData) => ({ ...prevData, actualDebt: 0 }));
            }
          }}
          sx={{ mb: 2 }}
        />
        <TextField
          label={t('billForm.totalBalance')}
          fullWidth
          type="text"
          value={formData.totalBalance}
          onChange={(e) => handleNumericChange(e, 'totalBalance')}
          onFocus={() => {
            if (formData.totalBalance === 0) {
              setFormData((prevData) => ({ ...prevData, totalBalance: '' }));
            }
          }}
          onBlur={() => {
            if (formData.totalBalance === '') {
              setFormData((prevData) => ({ ...prevData, totalBalance: 0 }));
            }
          }}
          sx={{ mb: 2 }}
        />
        <TextField
          label={t('billForm.remaining')}
          disabled
          fullWidth
          type="text"
          value={formData.remainingAmount}
          onChange={(e) => handleNumericChange(e, 'remainingAmount')}
          onFocus={() => {
            if (formData.remainingAmount === 0) {
              setFormData((prevData) => ({ ...prevData, remainingAmount: '' }));
            }
          }}
          onBlur={() => {
            if (formData.remainingAmount === '') {
              setFormData((prevData) => ({ ...prevData, remainingAmount: 0 }));
            }
          }}
          sx={{ mb: 2 }}
        />
        <FormControlLabel
          sx={{ display: 'block', mb: 1 }}
          control={
            <Checkbox
              checked={useExistingValue}
              onChange={handleUseExistingValueChange}
              disabled={!items || items.length === 0 || !isNewBill}
            />
          }
          label={t('billForm.useExisting')}
        />
        {useExistingValue && (
          <>
            <Select
              value={selectedExistingBill}
              onChange={handleExistingBillChange}
              fullWidth
              sx={{ mb: 2 }}
            >
              <MenuItem value="" disabled>
                {t('billForm.selectExisting')}
              </MenuItem>
              {Array.isArray(items) &&
                // Deduplicate by name keeping the most recent entry per bill name.
                // A Map keyed by name is iterated in insertion order; since items
                // arrive sorted ascending by date, each repeated name overwrites
                // the previous one — leaving only the latest occurrence per name.
                Array.from(
                  new Map(items.map((b) => [b.name, b])).values()
                ).map((bill) => (
                  <MenuItem key={bill.id} value={bill.name}>
                    {bill.name}
                  </MenuItem>
                ))}
            </Select>
          </>
        )}
        {/* ── Existing documents (edit mode only) ─────────────────────── */}
        {!isNewBill && (
          <Box sx={{ mb: 2 }}>
            <Divider sx={{ mb: 1 }} />
            <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1 }}>
              {t('billForm.documents')}
              {docsLoading && <CircularProgress size={14} sx={{ ml: 1 }} />}
              {pendingDeletes.size > 0 && (
                <Chip
                  label={t('billForm.pendingDeletes', { count: pendingDeletes.size })}
                  color="error"
                  size="small"
                  variant="outlined"
                  sx={{ ml: 1, fontSize: '0.65rem' }}
                />
              )}
            </Typography>
            {!docsLoading && existingDocuments.length === 0 && (
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                {t('billForm.noDocs')}
              </Typography>
            )}
            {existingDocuments.length > 0 && (
              <List dense disablePadding>
                {existingDocuments.map((doc) => {
                  const stagedForDelete = pendingDeletes.has(doc.id);
                  return (
                    <ListItem
                      key={doc.id}
                      disablePadding
                      sx={{
                        mb: 0.5,
                        border: '1px solid',
                        borderColor: stagedForDelete ? 'error.main' : 'divider',
                        borderRadius: 1,
                        px: 1,
                        opacity: stagedForDelete ? 0.5 : 1,
                        bgcolor: stagedForDelete ? 'error.light' : undefined,
                      }}
                    >
                      <ListItemText
                        primary={doc.originalName}
                        secondary={
                          stagedForDelete
                            ? t('billForm.willDelete')
                            : `${(doc.sizeBytes / 1024).toFixed(1)} KB · ${new Date(doc.uploadedAt).toLocaleDateString(getLocale())}`
                        }
                        primaryTypographyProps={{
                          variant: 'body2',
                          noWrap: true,
                          style: stagedForDelete ? { textDecoration: 'line-through' } : {},
                        }}
                        secondaryTypographyProps={{ variant: 'caption', color: stagedForDelete ? 'error' : 'text.secondary' }}
                      />
                      <ListItemSecondaryAction>
                        {/* View — disabled when staged for delete */}
                        <IconButton
                          size="small"
                          title={t('billForm.view')}
                          aria-label={t('billForm.view')}
                          disabled={stagedForDelete}
                          onClick={() => openDocumentInNewTab(data.id, doc.id)}
                        >
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                        {/* Replace — disabled when staged for delete */}
                        <IconButton
                          size="small"
                          title={t('billForm.replace')}
                          aria-label={t('billForm.replace')}
                          disabled={stagedForDelete}
                          color={documentAction?.docId === doc.id ? 'primary' : 'default'}
                          onClick={() => handleReplaceDocument(doc.id)}
                        >
                          <RefreshIcon fontSize="small" />
                        </IconButton>
                        {/* Delete / Undo — toggles staging */}
                        <IconButton
                          size="small"
                          title={stagedForDelete ? t('billForm.undoDelete') : t('billForm.delete')}
                          aria-label={stagedForDelete ? t('billForm.undoDelete') : t('billForm.delete')}
                          onClick={() => handleDeleteDocument(doc.id)}
                        >
                          {stagedForDelete
                            ? <UndoIcon fontSize="small" sx={{ color: 'gold.text' }} />
                            : <DeleteIcon fontSize="small" color="error" />}
                        </IconButton>
                      </ListItemSecondaryAction>
                    </ListItem>
                  );
                })}
              </List>
            )}
            <Divider sx={{ mt: 1, mb: 2 }} />
          </Box>
        )}

        {/* ── Dropzone label changes when in replace mode ───────────────── */}
        {documentAction?.type === 'replace' && (
          <Chip
            label={t('billForm.replacing', { name: existingDocuments.find((d) => d.id === documentAction.docId)?.originalName ?? t('billForm.document') })}
            onDelete={() => { setDocumentAction(null); setFile(null); }}
            color="primary"
            variant="outlined"
            size="small"
            sx={{ mb: 1 }}
          />
        )}

        <FileDropzone
          onSave={(uploadedFile) => setFile(uploadedFile)}
          pendingFile={file}
        />
      </DialogContent>
      <DialogActions sx={{ display: 'flex', justifyContent: 'center' }}>
        <Button variant="contained" color="error" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button variant="contained" onClick={handleSaveClick} color="primary">
          {t('common.save')}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default BillForm;
