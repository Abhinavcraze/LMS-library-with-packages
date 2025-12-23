import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form'; // 1. IMPORT REACT HOOK FORM
import './Dashboard.css';
import { FaSearch, FaHistory, FaTrash, FaPlus, FaCheckCircle, FaTimes, FaExclamationTriangle, FaUserShield, FaFileCsv, FaEye, FaArrowLeft, FaPrint } from 'react-icons/fa';
import { HiOutlineDocumentReport } from "react-icons/hi";
import { IoIosArrowBack, IoIosArrowForward } from 'react-icons/io';
import { getBooks, getUsers, getTransactions, addBookToDB, deleteBookFromDB, borrowBookDB, returnBookDB, deleteUserFromDB, addUserToDB, updateUserPasswordDB } from '../db';
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  flexRender,
  createColumnHelper,
} from '@tanstack/react-table';

// --- HELPER COMPONENT FOR REUSABLE TABLE RENDERING ---
const TableComponent = ({ data, columns, showPagination = false, rowsPerPage = 5 }) => {
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: showPagination ? getPaginationRowModel() : undefined,
    initialState: {
      pagination: {
        pageSize: rowsPerPage,
      },
    },
  });

  return (
    <>
      <table className="custom-table">
        <thead>
          {table.getHeaderGroups().map(headerGroup => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map(header => (
                <th key={header.id} style={{ textAlign: header.column.columnDef.meta?.align || 'left' }}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.length > 0 ? (
            table.getRowModel().rows.map(row => (
              <tr key={row.id}>
                {row.getVisibleCells().map(cell => (
                  <td key={cell.id} style={{ textAlign: cell.column.columnDef.meta?.align || 'left' }}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={columns.length} style={{ textAlign: 'center', padding: '20px' }}>
                No records found.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {showPagination && table.getRowModel().rows.length > 0 && (
        <div className="pagination-area" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: '20px', gap: '15px' }}>
          <button
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            style={{ padding: '8px 15px', border: 'none', background: '#eee', borderRadius: '5px', cursor: !table.getCanPreviousPage() ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 'bold', color: !table.getCanPreviousPage() ? '#aaa' : '#333' }}
          >
            <IoIosArrowBack /> Prev
          </button>
          <span style={{ fontWeight: 'bold', color: '#555' }}>
            Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
          </span>
          <button
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            style={{ padding: '8px 15px', border: 'none', background: '#eee', borderRadius: '5px', cursor: !table.getCanNextPage() ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 'bold', color: !table.getCanNextPage() ? '#aaa' : '#333' }}
          >
            Next <IoIosArrowForward />
          </button>
        </div>
      )}
    </>
  );
};

const Dashboard = ({ user, setUser }) => {
  const navigate = useNavigate();

  // --- ROLES HELPER ---
  const isStudent = user?.role === 'Student';
  const isAdmin = user?.role === 'Admin';

  // --- REACT HOOK FORM SETUP ---
  // 1. Book Form
  const { 
    register: registerBook, 
    handleSubmit: handleSubmitBook, 
    reset: resetBook,
    formState: { errors: bookErrors } 
  } = useForm();

  // 2. Librarian Form
  const { 
    register: registerLib, 
    handleSubmit: handleSubmitLib, 
    reset: resetLib,
    formState: { errors: libErrors } 
  } = useForm();

  // 3. Password Update Form
  const { 
    register: registerPass, 
    handleSubmit: handleSubmitPass, 
    reset: resetPass,
    formState: { errors: passErrors } 
  } = useForm();


  // --- STATE ---
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedStudent, setSelectedStudent] = useState(null);

  const [books, setBooks] = useState([]);
  const [students, setStudents] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [transactions, setTransactions] = useState([]);
  
  // UI State & Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All Categories");
  const [statusFilter, setStatusFilter] = useState("All Statuses");

  const [showAddModal, setShowAddModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  
  // Borrow & Return Modals
  const [showBorrowConfirm, setShowBorrowConfirm] = useState(false);
  const [showReturnConfirm, setShowReturnConfirm] = useState(false);
  
  // History Modal States
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyData, setHistoryData] = useState([]);
  const [historyBookTitle, setHistoryBookTitle] = useState("");

  // Welcome Popup
  const [showWelcomeModal, setShowWelcomeModal] = useState(true);

  // New states
  const [selectedBook, setSelectedBook] = useState(null);
  
  // Removed manual form states (newBook, newLibrarian, profilePassword)

  // --- LOAD DATA (Wrapped in useCallback) ---
  const refreshData = useCallback(async () =>  {
    const allBooks = await getBooks();
    const allUsers = await getUsers();
    const allTrans = await getTransactions();

    setBooks(allBooks.reverse());
    setStudents(allUsers.filter(u => u.role === 'Student'));
    setAdmins(allUsers.filter(u => u.role === 'Admin' || u.role === 'Librarian'));
    setTransactions(allTrans);
  }, []);

    useEffect(() => {
    if (!user) { navigate('/'); return; }
    refreshData();
  }, [user, navigate, refreshData]);

  // --- HANDLERS (Wrapped in useCallback) ---
  const handleLogout = useCallback(() => { setUser(null); navigate('/'); }, [setUser, navigate]);

  // UPDATED: Handle Save Book using RHF data
  const handleSaveBook = useCallback(async (data) => {
    // data contains { title, author, category }
    await addBookToDB(data);
    setShowAddModal(false);
    resetBook(); // Clear form
    refreshData();
  }, [refreshData, resetBook]);

  const confirmDelete = useCallback(async () => {
    if (selectedBook) {
      await deleteBookFromDB(selectedBook.id);
      setShowDeleteModal(false);
      refreshData();
    }
  }, [selectedBook, refreshData]);

  const handleBorrowClick = useCallback((book) => { setSelectedBook(book); setShowBorrowConfirm(true); }, []);
  
  const confirmBorrow = useCallback(async () => {
    if (selectedBook) {
      await borrowBookDB(selectedBook.id, user.username);
      setShowBorrowConfirm(false);
      refreshData();
      alert("Book Borrowed Successfully!");
    }
  }, [selectedBook, user.username, refreshData]);

  const handleReturnClick = useCallback((book) => { setSelectedBook(book); setShowReturnConfirm(true); }, []);
  
  const confirmReturn = useCallback(async () => {
    if (selectedBook) {
      await returnBookDB(selectedBook.id, user.username);
      setShowReturnConfirm(false);
      refreshData();
      alert("Book Returned Successfully!");
    }
  }, [selectedBook, user.username, refreshData]);

  // UPDATED: Handle Create Librarian using RHF data
  const handleCreateLibrarian = useCallback(async (data) => {
    // data contains { username, password }
    await addUserToDB({ ...data, role: 'Librarian' });
    resetLib(); // Clear form
    refreshData();
  }, [refreshData, resetLib]);

  const handleDeleteUser = useCallback(async (id) => {
    if(window.confirm("Are you sure?")) {
      await deleteUserFromDB(id);
      refreshData();
    }
  }, [refreshData]);

  const handleViewProfile = useCallback((student) => {
    setSelectedStudent(student);
    resetPass(); // Clear password field when opening profile
    setActiveTab('student_profile');  
  }, [resetPass]);
  
  // UPDATED: Handle Password Update using RHF data
  const handlePasswordUpdate = useCallback(async (data) => {
    const { password } = data;
    
    let targetId;
    if (selectedStudent) {
      targetId = selectedStudent.id;    
    } else {
      const currentUser = students.find(s => s.username === user.username) || admins.find(a => a.username === user.username);
      if(currentUser) targetId = currentUser.id;
    }

    if (targetId) {
      await updateUserPasswordDB(targetId, password);
      resetPass(); // Clear form
      alert(`Password updated successfully!`);
      refreshData();
    } else {
      alert("Error finding user ID.");
    }
  }, [selectedStudent, students, admins, user.username, refreshData, resetPass]);

  const handleHistoryClick = useCallback((book) => {
    const bookHistory = transactions.filter(t => t.bookTitle === book.title);
    
    const processedHistory = bookHistory.map(t => {
      let days = 0;
      const borrowDate = new Date(t.borrowDate);
      if(t.returnDate !== "-" && t.returnDate) {
        const returnDate = new Date(t.returnDate);
        const diff = Math.abs(returnDate - borrowDate);
         days = Math.ceil(diff / (1000 * 60 * 60 * 24));
      } else {
        const today = new Date();
        const diff = Math.abs(today - borrowDate);
         days = Math.ceil(diff / (1000 * 60 * 60 * 24));
      }
      return { ...t, duration: days };
    });

    setHistoryData(processedHistory);
    setHistoryBookTitle(book.title);
    setShowHistoryModal(true);
  }, [transactions]);

  const exportToCSV = useCallback(() => {
    if (transactions.length === 0) {
      alert("No transactions to export.");
      return;
    }
    const headers = ["Book Title", "User", "Borrow Date", "Return Date", "Status"];
    const rows = transactions.map(t => [t.bookTitle, t.username, t.borrowDate, t.returnDate, t.status]);
    let csvContent = "data:text/csv;charset=utf-8," + headers.join(",") + "\n" + rows.map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "transactions_report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [transactions]);

  // ==========================================
  // --- TANSTACK CONFIGURATIONS (TOP LEVEL) ---
  // ==========================================

  // 1. DASHBOARD / BOOKS CONFIG
  const filteredBooks = useMemo(() => {
    return books.filter(b => {
      const matchesSearch = b.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            b.author.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = categoryFilter === "All Categories" || b.category === categoryFilter;
      const matchesStatus = statusFilter === "All Statuses" || b.status === statusFilter;
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [books, searchTerm, categoryFilter, statusFilter]);

  // --- NEW HANDLERS FOR DASHBOARD EXPORT & PRINT ---
  
  const exportBooksToCSV = useCallback(() => {
    if (filteredBooks.length === 0) {
      alert("No books to export.");
      return;
    }
    const headers = ["Title", "Author", "Category", "Status"];
    const rows = filteredBooks.map(b => [b.title, b.author, b.category, b.status]);
    let csvContent = "data:text/csv;charset=utf-8," + headers.join(",") + "\n" + rows.map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "books_list.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [filteredBooks]);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  // ---------------------------------------------------

  const bookColumns = useMemo(() => {
    const columnHelper = createColumnHelper();
    return [
      columnHelper.display({
        header: 'S.no',
        id: 'sno',
        cell: info => info.row.index + 1, 
      }),
      columnHelper.accessor('title', {
        header: 'Title',
        cell: info => <span className="fw-bold">{info.getValue()}</span>
      }),
      columnHelper.accessor('author', { header: 'Author' }),
      columnHelper.accessor('category', { header: 'Category' }),
      columnHelper.accessor('status', {
        header: 'Status',
        meta: { align: 'center' },
        cell: info => <span className={`status-badge ${info.getValue().toLowerCase()}`}>{info.getValue()}</span>
      }),
      columnHelper.display({
        id: 'actions',
        header: 'Actions',
        meta: { align: 'right' },
        cell: (info) => {
          const book = info.row.original;
          const activeTransaction = transactions.find(t => t.bookTitle === book.title && t.status === 'Borrowed');
          const isBorrowedByCurrentUser = activeTransaction && activeTransaction.username === user.username;

          return (
            <div style={{ textAlign: 'right' }}>
              {isStudent && (
                <>
                  {book.status === 'Available' && (
                    <button className="btn-view-profile" onClick={() => handleBorrowClick(book)}>Borrow</button>
                  )}
                  {book.status === 'Borrowed' && isBorrowedByCurrentUser && (
                    <button className="btn-view-profile" style={{backgroundColor: '#9e9e9eff'}} onClick={() => handleReturnClick(book)}>Return</button>
                  )}
                  {book.status === 'Borrowed' && !isBorrowedByCurrentUser && (
                     <span style={{color:'#999', fontSize:'12px'}}>Unavailable</span>
                  )}
                </>
              )}
              {!isStudent && (
                <>
                  <button className="action-btn history" onClick={() => handleHistoryClick(book)}><FaHistory /></button>
                  {isAdmin && ( 
                    <button className="action-btn delete" onClick={() => { setSelectedBook(book); setShowDeleteModal(true); }}><FaTrash /></button>
                  )}
                </>
              )}
            </div>
          );
        }
      }),
    ];
  }, [transactions, isStudent, isAdmin, user, handleBorrowClick, handleReturnClick, handleHistoryClick]);

  // 2. STUDENTS LIST CONFIG
  const studentColumns = useMemo(() => {
    const columnHelper = createColumnHelper();
    return [
      columnHelper.display({ header: 'Student Id', id: 'sno', cell: info => info.row.index + 1 }),
      columnHelper.accessor('username', { header: 'Username' }),
      columnHelper.display({
        id: 'actions',
        header: 'Actions',
        meta: { align: 'right' },
        cell: info => (
          <div style={{ textAlign: 'right' }}>
            <button className="btn-view-profile" onClick={() => handleViewProfile(info.row.original)}>
              <FaEye /> View Profile
            </button>
          </div>
        )
      })
    ];
  }, [handleViewProfile]);

  // 3. STUDENT PROFILE HISTORY CONFIG
  const profileHistoryColumns = useMemo(() => {
    const columnHelper = createColumnHelper();
    return [
      columnHelper.accessor('bookTitle', { header: 'Title' }),
      columnHelper.accessor('borrowDate', { header: 'Borrow Date' }),
      columnHelper.accessor('returnDate', { header: 'Return Date' }),
      columnHelper.accessor('status', { header: 'Status' }),
    ];
  }, []);

  // 4. OVERDUE REPORT CONFIG
  const overdueItems = useMemo(() => {
    return transactions.filter(t => {
      if (t.status !== 'Borrowed') return false;
      const borrowDate = new Date(t.borrowDate);
      const today = new Date();
      const diffTime = Math.abs(today - borrowDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
      t.tempDaysOverdue = diffDays; 
      return diffDays > 6;
    });
  }, [transactions]);

  const overdueColumns = useMemo(() => {
    const columnHelper = createColumnHelper();
    return [
      columnHelper.accessor('bookTitle', { header: 'Book Title' }),
      columnHelper.accessor('username', { header: 'Borrowed By' }),
      columnHelper.accessor('borrowDate', { header: 'Borrow Date' }),
      columnHelper.accessor('tempDaysOverdue', { 
        header: 'Days Overdue',
        meta: { align: 'center' },
        cell: info => <span style={{color:'red', fontWeight:'bold'}}>{info.getValue()}</span>
      }),
    ];
  }, []);

  // 5. TRANSACTIONS CONFIG
  const transactionColumns = useMemo(() => {
    const columnHelper = createColumnHelper();
    return [
      columnHelper.accessor('bookTitle', { header: 'Book Title' }),
      columnHelper.accessor('username', { header: 'User' }),
      columnHelper.accessor('borrowDate', { header: 'Borrow Date' }),
      columnHelper.accessor('returnDate', { header: 'Return Date' }),
      columnHelper.accessor('status', { header: 'Status' }),
    ];
  }, []);

  // 6. ADMIN CONFIG
  const adminColumns = useMemo(() => {
    const columnHelper = createColumnHelper();
    return [
      columnHelper.accessor('username', { header: 'Username' }),
      columnHelper.accessor('role', { header: 'Role' }),
      columnHelper.display({
        id: 'action',
        header: 'Action',
        cell: info => info.row.original.role !== 'Admin' && <button className="btn-del-red" onClick={() => handleDeleteUser(info.row.original.id)}>Delete</button>
      })
    ];
  }, [handleDeleteUser]);

  // 7. HISTORY MODAL CONFIG
  const historyModalColumns = useMemo(() => {
    const columnHelper = createColumnHelper();
    return [
      columnHelper.accessor('username', { header: 'User' }),
      columnHelper.accessor('borrowDate', { header: 'Borrow Date' }),
      columnHelper.accessor('returnDate', { header: 'Return Date' }),
      columnHelper.accessor('duration', { 
        header: 'Duration (Days)', 
        meta: { align: 'center' },
        cell: info => <span style={{fontWeight:'bold'}}>{info.getValue()}</span>
      }),
    ];
  }, []);


  // ==========================================
  // --- RENDER FUNCTIONS (JSX ONLY) ---
  // ==========================================

  // 1. DASHBOARD
  const renderDashboard = () => {
    const overdueCount = transactions.filter(t => {
      if (t.status === 'Borrowed') {
        const borrowDate = new Date(t.borrowDate);
        const today = new Date();
        const diffTime = Math.abs(today - borrowDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays > 6;
      }
      return false;
    }).length;

    return ( 
      <>
        {/* Print Styles */}
        <style>
          {`
            @media print {
              .top-header, .stats-row, .filters-container, .pagination-area, .btn-add-new, .header-right, .footer, .btn-view-profile, .action-btn {
                display: none !important;
              }
              .table-card {
                box-shadow: none;
                padding: 0;
                margin: 0;
              }
              .custom-table {
                width: 100%;
                border-collapse: collapse;
              }
              .custom-table th, .custom-table td {
                border: 1px solid #ddd;
                padding: 8px;
              }
            }
          `}
        </style>

        {!isStudent && (
          <div className="stats-row">
            <div className="stat-card"><div><h3>Total Books</h3><h1>{books.length}</h1></div><HiOutlineDocumentReport className="stat-icon" /></div>
            <div className="stat-card"><div><h3>Available</h3><h1>{books.filter(b=>b.status==='Available').length}</h1></div><FaCheckCircle className="stat-icon" /></div>
            <div className="stat-card"><div><h3>Borrowed</h3><h1>{books.filter(b=>b.status==='Borrowed').length}</h1></div><FaTimes className="stat-icon" /></div>
            <div className="stat-card"><div><h3>Overdue</h3><h1>{overdueCount}</h1></div><FaExclamationTriangle className="stat-icon" /></div>
          </div>
        )}

        <div className="table-card">
          <div className="table-header-row">
            <h2>Book Collection</h2>
            {!isStudent && (
               <div style={{display:'flex', gap:'10px'}}>
                  <button className="btn-green" onClick={exportBooksToCSV} style={{display:'flex', alignItems:'center', gap:'5px', padding:'8px 12px', cursor:'pointer'}}>
                    <FaFileCsv /> Export
                  </button>
                  <button className="btn-blue-block" onClick={handlePrint} style={{backgroundColor:'#6c757d', display:'flex', alignItems:'center', gap:'5px', padding:'8px 12px', width:'auto'}}>
                    <FaPrint /> Print
                  </button>
                  <button className="btn-add-new" onClick={() => setShowAddModal(true)}><FaPlus /> Add New Book</button>
               </div>
            )}
          </div>
          <hr className="divider" />
          
          <div className="filters-container" style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'20px'}}>
            <div className="search-box" style={{display:'flex', alignItems:'center', border:'1px solid #ccc', padding:'8px', borderRadius:'5px', width:'300px'}}>
              <FaSearch className="search-icon" style={{color:'#888', marginRight:'10px'}} />
              <input type="text" placeholder="Search by title or author" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{border:'none', outline:'none', width:'100%'}}/>
            </div>
            <div className="dropdowns" style={{display:'flex', gap:'15px'}}>
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} style={{padding:'8px 12px', borderRadius:'5px', border:'1px solid #ccc', cursor:'pointer'}}>
                <option>All Categories</option><option>Fiction</option><option>Science</option><option>History</option>
              </select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{padding:'8px 12px', borderRadius:'5px', border:'1px solid #ccc', cursor:'pointer'}}>
                <option>All Statuses</option><option>Available</option><option>Borrowed</option>
              </select>
            </div>
          </div>

          <TableComponent 
            data={filteredBooks} 
            columns={bookColumns} 
            showPagination={true} 
            rowsPerPage={5} 
          />
        </div>
      </>
    );
  };

  // 2. STUDENTS LIST
  const renderStudents = () => (
    <div className="table-card full-height">
      <div className="table-header-row"><div style={{display:'flex', alignItems:'center', gap:'10px'}}><FaUserShield size={24} /> <h2>Student Management</h2></div></div>
      <hr className="divider" />
      <TableComponent data={students} columns={studentColumns} showPagination={false} />
    </div>
  );

  // 3. STUDENT PROFILE VIEW
  const renderStudentProfile = () => {
    const profileUser = selectedStudent;
    if(!profileUser) return null;

    const studentHistory = transactions.filter(t => t.username === profileUser.username);
    const activeBorrows = studentHistory.filter(t => t.status === 'Borrowed');

    return (
      <div className="profile-container">
        <div className="profile-header">
          <div style={{display:'flex', alignItems:'center', gap:'15px'}}>
            <div className="profile-icon-circle"><FaUserShield /></div>
            <h1>{profileUser.username} Profile</h1>
          </div>
          <button className="btn-back" onClick={() => setActiveTab('students')}><FaArrowLeft /> Back to Students List</button>
        </div>
        <hr className="divider" />
        
        <div className="profile-body">
          <div className="profile-card">
            <h3>Currently Borrowed Books</h3><hr className="divider" />
            {activeBorrows.length > 0 ? activeBorrows.map((b, i) => (<div key={i} className="borrow-row"><span>{b.bookTitle}</span><span className="badge-gray">Borrow Date: {b.borrowDate}</span></div>)) : <div className="no-data">No Books Currently Borrowed.</div>}
          </div>
          <div className="profile-card">
            <h3>Update Profile</h3><hr className="divider" />
            <label>New Password</label>
            {/* UPDATED: Profile Password Input using RHF */}
            <input 
              type="password" 
              placeholder="Enter New Password" 
              className="input-field" 
              {...registerPass("password", { required: true })}
            />
            {passErrors.password && <span style={{color:'red', fontSize:'12px'}}>Password is required</span>}
            <button className="btn-blue-block" onClick={handleSubmitPass(handlePasswordUpdate)}>Update Password</button>
          </div>
        </div>
        
        <div className="profile-card mt-20">
          <h3>Borrow History</h3><hr className="divider" />
          <TableComponent data={studentHistory} columns={profileHistoryColumns} showPagination={true} rowsPerPage={5} />
        </div>
      </div>
    );
  };

  // 4. OVERDUE REPORTS
  const renderOverdue = () => (
    <div className="table-card">
       <div className="table-header-row"><div style={{display:'flex', alignItems:'center', gap:'10px'}}><FaExclamationTriangle size={24} /> <h2>Overdue Books Reports</h2></div></div>
      <hr className="divider" />
      <TableComponent data={overdueItems} columns={overdueColumns} showPagination={false} />
    </div>
  );

  // 5. TRANSACTIONS
  const renderTransactions = () => (
    <div className="table-card">
      <div className="table-header-row"><div style={{display:'flex', alignItems:'center', gap:'10px'}}><h2>All Transactions</h2></div><button className="btn-green" onClick={exportToCSV}><FaFileCsv /> Export To CSV</button></div>
      <hr className="divider" />
      <TableComponent data={transactions} columns={transactionColumns} showPagination={false} />
    </div>
  );

  // 6. ADMIN MANAGEMENT
  const renderAdminManagement = () => (
    <div className="admin-layout">
       <div className="table-card" style={{flex:2}}>
          <h2>Admins & Librarians</h2>
          <TableComponent data={admins} columns={adminColumns} />
       </div>
       <div className="table-card" style={{flex:1, height:'fit-content'}}>
          <h3>Add New Librarian</h3>
          {/* UPDATED: Add Librarian inputs using RHF */}
          <div className="form-group">
            <label>Username</label>
            <input className="input-field-light" {...registerLib("username", { required: true })} />
            {libErrors.username && <span style={{color:'red', fontSize:'12px'}}>Required</span>}
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" className="input-field-light" {...registerLib("password", { required: true })} />
            {libErrors.password && <span style={{color:'red', fontSize:'12px'}}>Required</span>}
          </div>
          <button className="btn-blue-block" onClick={handleSubmitLib(handleCreateLibrarian)}>Create Librarian</button>
       </div>
    </div>
  );


  return (
    <div className="main-container">
      {/* HEADER */}
      <header className="top-header">
        <div className="header-left"><span className="brand-icon">🏛️</span><div className="brand-name"><h1>Library</h1><h2>System</h2></div></div>
        
        <nav className="header-nav"> 
          {!isStudent && (
            <button className={`nav-btn ${activeTab==='dashboard'?'active':''}`} onClick={()=>setActiveTab('dashboard')}>
              Dashboard
            </button>
          )}

          {!isStudent && (
             <>
               <button className={`nav-btn ${activeTab==='students' || activeTab==='student_profile' ?'active':''}`} onClick={()=>setActiveTab('students')}>Students</button>
               <button className={`nav-btn ${activeTab==='overdue'?'active':''}`} onClick={()=>setActiveTab('overdue')}>Overdue Report</button>
               <button className={`nav-btn ${activeTab==='transactions'?'active':''}`} onClick={()=>setActiveTab('transactions')}>All Transactions</button>
             </>
          )}      
          
          {isAdmin && (
            <button className={`nav-btn ${activeTab==='admin'?'active':''}`} onClick={()=>setActiveTab('admin')}>Admin Management</button>
          )}
        </nav>
          
        <div className="header-right"><span>Welcome, {user?.username}! ({user?.role})</span><button onClick={handleLogout} className="logout-btn">Log out</button></div>
      </header>

      {/* CONTENT SWITCHER */}
      <div className="content-area">
        {activeTab === 'dashboard' && renderDashboard()}
        
        {activeTab === 'students' && !isStudent && renderStudents()}
        {activeTab === 'student_profile' && !isStudent && renderStudentProfile()}
        {activeTab === 'overdue' && !isStudent && renderOverdue()}
        {activeTab === 'transactions' && renderTransactions()}
        {activeTab === 'admin' && isAdmin && renderAdminManagement()}
      </div>

      <footer className="footer"><p>© 2025 Library Management System.Designed by Thulasikumar</p></footer>

      {/* --- CONFIRMATION MODALS --- */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content add-book-modal">
            <div className="modal-header"><h2>Add Book</h2></div>
            {/* UPDATED: Add Book Inputs using RHF */}
            <div className="modal-body">
              <div style={{marginBottom:'10px'}}>
                <input placeholder="Title" {...registerBook("title", { required: true })} style={{width:'100%', padding:'8px'}} />
                {bookErrors.title && <span style={{color:'red', fontSize:'12px'}}>Title is required</span>}
              </div>
              <div style={{marginBottom:'10px'}}>
                <input placeholder="Author" {...registerBook("author", { required: true })} style={{width:'100%', padding:'8px'}} />
                {bookErrors.author && <span style={{color:'red', fontSize:'12px'}}>Author is required</span>}
              </div>
              <div style={{marginBottom:'10px'}}>
                <input placeholder="Category" {...registerBook("category", { required: true })} style={{width:'100%', padding:'8px'}} />
                {bookErrors.category && <span style={{color:'red', fontSize:'12px'}}>Category is required</span>}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-save" onClick={handleSubmitBook(handleSaveBook)}>Save</button>
              <button className="btn-cancel" onClick={()=>setShowAddModal(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <div className="modal-overlay">
           <div className="modal-content delete-modal-content">
             <p className="delete-msg">Delete {selectedBook?.title}?</p>
             <div className="modal-footer center"><button className="btn-yes" onClick={confirmDelete}>Yes</button><button className="btn-no" onClick={()=>setShowDeleteModal(false)}>No</button></div>
           </div>
        </div>
      )}

      {showBorrowConfirm && (
        <div className="modal-overlay">
           <div className="modal-content delete-modal-content">
             <h2>Confirm Borrow</h2><p className="delete-msg">Do you want to borrow <b>{selectedBook?.title}</b>?</p>
             <div className="modal-footer center"><button className="btn-yes" style={{backgroundColor:'#4a56e2'}} onClick={confirmBorrow}>Yes, Borrow</button><button className="btn-no" onClick={()=>setShowBorrowConfirm(false)}>Cancel</button></div>
           </div>
        </div>
      )}

      {/* --- RETURN MODAL --- */}
      {showReturnConfirm && (
        <div className="modal-overlay">
           <div className="modal-content delete-modal-content">
             <h2>Confirm Return</h2><p className="delete-msg">Do you want to return <b>{selectedBook?.title}</b>?</p>
             <div className="modal-footer center"><button className="btn-yes" style={{backgroundColor:'#4a56e2'}} onClick={confirmReturn}>Yes, Return</button><button className="btn-no" onClick={()=>setShowReturnConfirm(false)}>Cancel</button></div>
           </div>
        </div>
      )}

      {/* --- HISTORY MODAL --- */}
      {showHistoryModal && (
        <div className="modal-overlay">
          <div className="modal-content history-modal">
             <h3>History for "{historyBookTitle}"</h3>
             <div style={{marginTop:'20px'}}>
               {historyData.length > 0 ? (
                  <TableComponent data={historyData} columns={historyModalColumns} />
               ) : <div className="no-history-msg" style={{margin:'40px 0', textAlign:'center', color:'#666'}}><p>No borrow history found for this book.</p></div>}
             </div>
             <div className="modal-footer center" style={{marginTop:'20px'}}><button className="btn-close-gray" style={{backgroundColor:'#ccc', border:'none', padding:'10px 30px', borderRadius:'5px', cursor:'pointer', fontWeight:'bold'}} onClick={() => setShowHistoryModal(false)}>Close</button></div>
          </div>
        </div>
      )}

      {/* --- WELCOME MODAL --- */}
      {showWelcomeModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{textAlign: 'center', width: '350px'}}>
             <div style={{margin: '10px 0 20px', color: '#6c63ff', fontSize: '50px'}}>
               <FaUserShield />
             </div>
             <h2 style={{margin: '0 0 10px'}}>Welcome Back!</h2>
             <h3 style={{margin: '0 0 20px', color: '#333'}}>{user.username}</h3>
             <p style={{color: '#666', marginBottom: '30px'}}>
               You have logged in successfully as <b>{user.role}</b>.
             </p>
             <button className="btn-blue-block" style={{margin: '0 auto', width: '100%', padding: '12px', fontSize: '16px'}} onClick={() => setShowWelcomeModal(false)}>Continue to Dashboard</button>
          </div>
        </div>
      )}

    </div>
  );
};

export default Dashboard;