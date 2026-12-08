import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import {
  Typography,
  Box,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Button,
  TablePagination,
  Checkbox,
  Dialog,
  DialogContent,
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, DragIndicator as DragIndicatorIcon, Visibility as VisibilityIcon } from '@mui/icons-material';
import { IconButton, MenuItem, Select } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import { format } from 'date-fns';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import DashboardCard from '../../../components/shared/DashboardCard';
import BillForm from './BillForm';
import BillDetailsDialog from './BillDetailsDialog';
import {
  getBillsByUserId,
  createBillByUserId,
  update,
  remove,
  reorderBills,
} from '../../../services/billsServices';
import { getLocale, t } from 'src/i18n';

/** Month name (1-12) in the interface language, capitalised for menus and headings. */
const monthName = (m) => {
  const name = new Date(2000, m - 1, 1).toLocaleDateString(getLocale(), { month: 'long' });
  return name.charAt(0).toUpperCase() + name.slice(1);
};
const num = (n) => Number(n).toLocaleString(getLocale());

const SortableTableRow = ({ row, index, editIndex, adding, handleCheckboxChange, handleEditClick, handleDeleteClick, handleViewClick }) => {
  const theme = useTheme();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: String(row.id) });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    background: isDragging ? theme.palette.grey[100] : undefined,
  };

  return (
    <TableRow ref={setNodeRef} style={style} key={row.id}>
      <TableCell>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <span {...attributes} {...listeners} aria-label={t('bills.dragHandle')} style={{ cursor: 'grab', color: theme.palette.grey[400], display: 'flex' }}>
            <DragIndicatorIcon fontSize="small" />
          </span>
          {row.counter}
        </Box>
      </TableCell>
      <TableCell>
        <Checkbox
          color="success"
          checked={row.isChecked}
          inputProps={{ 'aria-label': t('bills.markPaid', { name: row.name }) }}
          onChange={() => handleCheckboxChange(index)}
          disabled={editIndex === index || adding}
        />
      </TableCell>
      <TableCell>{format(row.billDate, 'yyyy-MM-dd')}</TableCell>
      <TableCell style={{ whiteSpace: 'pre-line' }}>{row.name}</TableCell>
      <TableCell style={{ whiteSpace: 'pre-line' }}>{num(row.amount)}</TableCell>
      <TableCell style={{ whiteSpace: 'pre-line' }}>{num(row.totalDebt)}</TableCell>
      <TableCell style={{ whiteSpace: 'pre-line' }}>{num(row.actualDebt)}</TableCell>
      <TableCell style={{ whiteSpace: 'pre-line' }}>{num(row.totalBalance)}</TableCell>
      <TableCell style={{ whiteSpace: 'pre-line' }}>{num(row.remainingAmount)}</TableCell>
      {/* Eye-button column — replaces the old GAP column */}
      <TableCell align="center">
        <IconButton size="small" aria-label={t('bills.view', { name: row.name })} onClick={() => handleViewClick(row)}>
          <VisibilityIcon fontSize="small" />
        </IconButton>
      </TableCell>
      <TableCell>
        <>
          <Button startIcon={<EditIcon />} aria-label={t('bills.edit', { name: row.name })} onClick={() => handleEditClick(index)} />
          <Button color="error" startIcon={<DeleteIcon />} aria-label={t('bills.delete', { name: row.name })} onClick={() => handleDeleteClick(index)} />
        </>
      </TableCell>
    </TableRow>
  );
};

const BillsTable = () => {
  const [data, setData] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [selectAll, setSelectAll] = useState(false);
  const [editIndex, setEditIndex] = useState(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [adding, setAdding] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [detailsBill, setDetailsBill] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [filteredData, setFilteredData] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [isSessionTimeoutModalOpen, setIsSessionTimeoutModalOpen] = useState(false);
  const [availableYears, setAvailableYears] = useState([]);
  const [availableMonths, setAvailableMonths] = useState([]);


  const [formData, setFormData] = useState({
    billDate: new Date(),
    name: '',
    amount: '',
    totalDebt: '',
    actualDebt: '',
    totalBalance: '',
    remainingAmount: '',
  });

  const fetchData = async () => {
    try {
      const userId = sessionStorage.getItem('userId');
      if (!userId) {
        console.error('User ID not found in session storage.');
        return;
      }

      const bills = await getBillsByUserId(sessionStorage.getItem('userId'));
      if (!bills || !bills.data) {
        if(bills.message.includes("status code 403")) {
          setIsSessionTimeoutModalOpen(true);
        }
        console.error('Failed to fetch bills or bills data is null.' + bills.message);
        return;
      }

      const formattedBills = bills.data.map((bill, index) => {
        const billDate = new Date(bill.billDate);
        const counter = index + 1;
        return {
          ...bill,
          billDate,
          counter,
        };
      });
      setData(formattedBills);
      const filtered = formattedBills.filter((item) => {
        const billDate = new Date(item.billDate);
        const matchesMonth =
          selectedMonth === '' || billDate.getMonth() + 1 === parseInt(selectedMonth);
        const matchesYear =
          selectedYear === '' || billDate.getFullYear() === parseInt(selectedYear);
        return matchesMonth && matchesYear;
      });
      setFilteredData(filtered);
      setTotalItems(bills.data.length);
      const { years, months } = getAvailableYearsAndMonths(formattedBills);
      setAvailableYears(years);
      setAvailableMonths(months);
      return formattedBills;
    } catch (error) {
      console.error('Error fetching data:', error);
      if (error.response && error.response.data.message.includes('JWT expired')) {
        console.log('JWT expired error detected');
        setIsSessionTimeoutModalOpen(true);
      }
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const sensors = useSensors(useSensor(PointerSensor));

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = filteredData.findIndex((r) => String(r.id) === active.id);
    const newIndex = filteredData.findIndex((r) => String(r.id) === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(filteredData, oldIndex, newIndex).map((item, i) => ({
      ...item,
      counter: i + 1,
    }));
    setFilteredData(reordered);

    // Also reorder in the full data array
    const movedId = filteredData[oldIndex].id;
    const fullOldIndex = data.findIndex((r) => r.id === movedId);
    const targetId = filteredData[newIndex].id;
    const fullNewIndex = data.findIndex((r) => r.id === targetId);
    if (fullOldIndex !== -1 && fullNewIndex !== -1) {
      const reorderedData = arrayMove(data, fullOldIndex, fullNewIndex).map((item, i) => ({
        ...item,
        counter: i + 1,
      }));
      setData(reorderedData);
      await reorderBills(reorderedData.map((r) => r.id));
    }
  };

  const handleEditClick = (index) => {
    const globalIndex = page * rowsPerPage + index;
    setEditIndex(globalIndex);
    // filteredData is what the table actually renders — always read from it,
    // not from `data`, which has a different order/length when filters are active.
    setFormData(filteredData[globalIndex]);
    setIsFormOpen(true);
  };

  const getBillsItems = async () => {
    await fetchData();
  };

  const handleAddClick = () => {
    setAdding(true);
    setFormData({
      billDate: new Date(),
      name: '',
      amount: '',
      totalDebt: '',
      actualDebt: '',
      totalBalance: '',
      remainingAmount: '',
    });
    setIsFormOpen(true);
  };

  const handleCancelButton = () => {
    if (adding) {
      setAdding(false);
    }
    setEditIndex(null);
    setIsFormOpen(false);
  };

  const handleDeleteClick = async (index) => {
    const globalIndex = page * rowsPerPage + index;
    const billToDelete = filteredData[globalIndex];
    await remove(billToDelete.id);
    await fetchData();
  };

  const handlePageChange = (event, newPage) => {
    setPage(newPage);
  };

  const handleRowsPerPage = (event) => {
    const newRowsPerPage = +event.target.value;
    setRowsPerPage(newRowsPerPage);
    setPage(0);
  };

  const handleCheckboxChange = async (index) => {
    const globalIndex = page * rowsPerPage + index;
    const updatedFilteredData = filteredData.map((item, i) =>
      i === globalIndex ? { ...item, isChecked: !item.isChecked } : item,
    );
    const itemToUpdate = updatedFilteredData[globalIndex];

    try {
      if (itemToUpdate.id) {
        await update({
          ...itemToUpdate,
          billDate: itemToUpdate.billDate instanceof Date
            ? itemToUpdate.billDate.toISOString()
            : itemToUpdate.billDate,
        });
      } else {
        const createdItem = await createBillByUserId(itemToUpdate);
        updatedFilteredData[globalIndex] = { ...itemToUpdate, id: createdItem.id };
      }
      setFilteredData(updatedFilteredData);

      setData((prev) =>
        prev.map((item) => (item.id === itemToUpdate.id ? { ...item, isChecked: itemToUpdate.isChecked } : item)),
      );

      const updatedSelectedItems = updatedFilteredData
        .filter((item) => item.isChecked)
        .map((item) => item.id);

      setSelectedItems(updatedSelectedItems);
      setSelectAll(updatedSelectedItems.length === updatedFilteredData.length);
    } catch (error) {
      console.error('Error updating checkbox state:', error);
    }
  };

  const handleSelectAll = () => {
    const updatedSelectAll = !selectAll;
    setSelectAll(updatedSelectAll);

    const updatedFilteredData = filteredData.map((item) => ({
      ...item,
      isChecked: updatedSelectAll,
    }));

    setFilteredData(updatedFilteredData);
    setSelectedItems(updatedSelectAll ? updatedFilteredData.map((item) => item.id) : []);
  };

  const handleDeleteSelected = async () => {
    try {
      for (const id of selectedItems) {
        await remove(id);
      }

      setSelectedItems([]);
      setSelectAll(false);
      await fetchData();
    } catch (error) {
      console.error('Error deleting selected items:', error);
    }
  };

  const handleMonthChange = (event) => {
    const month = event.target.value;
    setSelectedMonth(month);
    const filtered = data.filter((item) => {
      const billDate = new Date(item.billDate);
      const matchesMonth = month === '' || billDate.getMonth() + 1 === parseInt(month);
      const matchesYear = selectedYear === '' || billDate.getFullYear() === parseInt(selectedYear);
      return matchesMonth && matchesYear;
    });
    setFilteredData(filtered);
    setPage(0);
  };

  const handleYearChange = (event) => {
    const year = event.target.value;
    setSelectedYear(year);

    const filtered = data.filter((item) => {
      const billDate = new Date(item.billDate);
      const matchesMonth =
        selectedMonth === '' || billDate.getMonth() + 1 === parseInt(selectedMonth);
      const matchesYear = year === '' || billDate.getFullYear() === parseInt(year);
      return matchesMonth && matchesYear;
    });

    setFilteredData(filtered);
    setPage(0);
  };

  const getAvailableYearsAndMonths = (data) => {
    const years = new Set();
    const months = new Set();
  
    data.forEach((item) => {
      const billDate = new Date(item.billDate);
      years.add(billDate.getFullYear());
      months.add(billDate.getMonth() + 1);
    });
  
    return {
      years: Array.from(years).sort((a, b) => a - b),
      months: Array.from(months).sort((a, b) => a - b),
    };
  };

  const getFinalRemainingAmount = () => {
    if (filteredData.length === 0) return null;
    const lastItem = filteredData[filteredData.length - 1];
    return lastItem.remainingAmount;
  };

  const handleViewClick = (row) => {
    setDetailsBill(row);
    setIsDetailsOpen(true);
  };


  return (
    <DashboardCard>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6" fontWeight={600}>
          {t('bills.title')}
        </Typography>
        <Button startIcon={<AddIcon />} aria-label={t('bills.add')} sx={{ ml: 2 }} onClick={handleAddClick} />
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography
          variant="body1"
          sx={{
            fontWeight: 600,
            mr: 2,
            color: getFinalRemainingAmount() < 0 ? 'error.main' : 'success.main',
          }}
        >
        {selectedYear || selectedMonth
      ? t('bills.remaining', {
          year: selectedYear || t('bills.allYears'),
          month: selectedMonth ? monthName(selectedMonth) : t('bills.allMonths'),
          amount: getFinalRemainingAmount() !== null ? num(getFinalRemainingAmount()) : t('bills.na'),
        })
      : t('bills.noFilter')}
        </Typography>
        <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Select
            value={selectedYear}
            onChange={handleYearChange}
            displayEmpty
            sx={{ width: 150, mr: 2 }}
            disabled={data.length === 0}
            inputProps={{ 'aria-label': t('bills.filterYear') }}
          >
            <MenuItem value="">
              <em>{t('bills.allYears')}</em>
            </MenuItem>
            {[2025, 2026, 2027, 2028, 2029, 2030].map((year) => (
              <MenuItem key={year} value={year} disabled={!availableYears.includes(year)}>
                {year}
              </MenuItem>
            ))}
          </Select>
          <Select
            value={selectedMonth}
            onChange={handleMonthChange}
            displayEmpty
            sx={{ width: 200 }}
            disabled={data.length === 0}
            inputProps={{ 'aria-label': t('bills.filterMonth') }}
          >
            <MenuItem value="">
              <em>{t('bills.allMonths')}</em>
            </MenuItem>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((value) => ({ value, label: monthName(value) })).map((month) => (
              <MenuItem
                key={month.value}
                value={month.value}
                disabled={!availableMonths.includes(month.value)}
              >
                {month.label}
              </MenuItem>
            ))}
          </Select>
        </Box>
      </Box>
      <Box sx={{ mt: 2, width: { xs: '280px', sm: 'auto' } }}>
        {data.length === 0 ? (
          <Alert severity="warning">
            <AlertTitle>{t('bills.emptyTitle')}</AlertTitle>
            {t('bills.emptyBody')} <strong>{t('bills.emptyCta')}</strong>
          </Alert>
        ) : (
          <>
            <Table aria-label={t('bills.tableLabel')}>
              <StyledTable>
                <TableHead>
                  <TableRow>
                    <TableCell>
                      <Typography variant="subtitle2" fontWeight={600}>
                        {t('bills.colItem')}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Checkbox
                        color="success"
                        checked={selectAll}
                        inputProps={{ 'aria-label': t('bills.selectAll') }}
                        onChange={handleSelectAll}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="subtitle2" fontWeight={600}>
                        {t('bills.colDate')}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="subtitle2" fontWeight={600}>
                        {t('bills.colName')}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="subtitle2" fontWeight={600}>
                        {t('bills.colAmount')}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="subtitle2" fontWeight={600}>
                        {t('bills.colTotalDebt')}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="subtitle2" fontWeight={600}>
                        {t('bills.colActualDebt')}
                      </Typography>
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'normal', wordWrap: 'break-word' }}>
                      <Typography variant="subtitle2" fontWeight={600}>
                        {t('bills.colTotalBalance')}
                      </Typography>
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'normal' }}>
                      <Typography variant="subtitle2" fontWeight={600}>
                        {t('bills.colRemaining')}
                      </Typography>
                    </TableCell>
                    <TableCell />
                    <TableCell>
                      <Button
                        color="error"
                        startIcon={<DeleteIcon />}
                        aria-label={t('bills.deleteSelected')}
                        onClick={handleDeleteSelected}
                        disabled={selectedItems.length === 0}
                      />
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                    <SortableContext
                      items={filteredData.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((r) => String(r.id))}
                      strategy={verticalListSortingStrategy}
                    >
                      {filteredData
                        .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                        .map((row, index) => (
                          <SortableTableRow
                            key={row.id}
                            row={row}
                            index={index}
                            editIndex={editIndex}
                            adding={adding}
                            handleCheckboxChange={handleCheckboxChange}
                            handleEditClick={handleEditClick}
                            handleDeleteClick={handleDeleteClick}
                            handleViewClick={handleViewClick}
                          />
                        ))}
                    </SortableContext>
                  </DndContext>
                </TableBody>
              </StyledTable>
            </Table>
            <TablePagination
              rowsPerPageOptions={[5, 10, 15, 20, 25, 50, 100]}
              component="div"
              count={totalItems}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={handlePageChange}
              onRowsPerPageChange={handleRowsPerPage}
              labelRowsPerPage={t('bills.rowsPerPage')}
              labelDisplayedRows={({ from, to, count }) => t('bills.displayedRows', { from, to, count })}
            />
          </>
        )}
      </Box>
      <Dialog open={isFormOpen} onClose={handleCancelButton}>
        <DialogContent>
          <BillForm
            isOpen={isFormOpen}
            onClose={handleCancelButton}
            onSave={getBillsItems}
            data={formData}
            items={data}
            title={adding ? t('bills.newBill') : formData.name}
            user={sessionStorage.getItem('userId')}
          />
        </DialogContent>
      </Dialog>
      <BillDetailsDialog
        isOpen={isDetailsOpen}
        onClose={() => { setIsDetailsOpen(false); setDetailsBill(null); }}
        bill={detailsBill}
      />
      <Dialog open={isSessionTimeoutModalOpen} onClose={() => { }}>
        <DialogContent>
          <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
            {t('bills.sessionTitle')}
          </Typography>
          <Typography variant="body1" sx={{ mb: 2 }}>
            {t('bills.sessionBody')}
          </Typography>
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
          <Button
            variant="contained"
            color="primary"
            onClick={() => {
              sessionStorage.clear();
              window.location.href = '/auth/login';
            }}
          >
            {t('bills.accept')}
          </Button>
        </Box>
        </DialogContent>
      </Dialog>
    </DashboardCard>
  );
};

const StyledTable = styled(Table)`
  white-space: nowrap;
  mt: 2;
  min-width: 600;
  table-layout: fixed;
`;

export default BillsTable;
