import React, { useState, useMemo, useEffect, useDeferredValue } from 'react';
import { Student, ClassSession, formatVND } from '../types';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { GripVertical, Edit2, Trash2, Search, Filter, LayoutGrid, List, AlertTriangle, MoreVertical, Calendar, DollarSign, BookOpen, Wallet, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getAvatarColor, getStudentPastelColor } from './StudentManagementUtils';
import { Select } from './ui/Select';
import { Input } from './ui/Input';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';
import { Badge } from './ui/Badge';
import { Card } from './ui/Card';
import { soundEffects } from '../utils/soundEffects';

interface Props {
  students: Student[];
  classes?: ClassSession[];
  onUpdate: (student: Student) => void;
  onDelete: (id: string) => void;
  onSelect: (student: Student) => void;
  onEdit: (student: Student) => void;
}

export default function StudentList({ students, classes = [], onUpdate, onDelete, onSelect, onEdit }: Props) {
  const [searchQueryRaw, setSearchQueryRaw] = useState('');
  const searchQuery = useDeferredValue(searchQueryRaw);
  const [filter, setFilter] = useState<'all' | 'active' | 'unpaid' | 'upcoming' | 'inactive'>('all');
  
  const [sortBy, setSortBy] = useState<'order' | 'nameAsc' | 'nameDesc' | 'feeDesc'>(() => {
    const saved = localStorage.getItem('tutorflow_sortBy');
    return (saved as any) || 'order';
  });
  
  const [viewMode, setViewMode] = useState<'list' | 'grid'>(() => {
    const saved = localStorage.getItem('tutorflow_viewMode');
    return (saved as any) || 'list';
  });

  // Pagination states for high performance UI
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    localStorage.setItem('tutorflow_sortBy', sortBy);
  }, [sortBy]);

  useEffect(() => {
    localStorage.setItem('tutorflow_viewMode', viewMode);
  }, [viewMode]);

  // Reset to first page when search filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filter, sortBy]);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const studentStats = useMemo(() => {
    const stats: Record<string, { unpaidCount: number, hasUpcoming: boolean }> = {};
    const today = new Date().toISOString().split('T')[0];
    
    students.forEach(s => {
      const studentClasses = classes.filter(c => c.studentId === s.id);
      const unpaidCount = studentClasses.filter(c => !c.isPaid).length;
      const hasUpcoming = studentClasses.some(c => c.date >= today);
      stats[s.id] = { unpaidCount, hasUpcoming };
    });
    return stats;
  }, [students, classes]);

  const filteredAndSortedStudents = useMemo(() => {
    let result = [...students];

    // Search
    if (searchQuery) {
      const lowerQ = searchQuery.toLowerCase();
      result = result.filter(s => 
        s.name?.toLowerCase().includes(lowerQ) || 
        s.firstName?.toLowerCase().includes(lowerQ) || 
        s.lastName?.toLowerCase().includes(lowerQ) ||
        s.occupation?.toLowerCase().includes(lowerQ) ||
        s.goal?.toLowerCase().includes(lowerQ)
      );
    }

    // Filter
    if (filter === 'active') {
      result = result.filter(s => s.status !== 'inactive');
    } else if (filter === 'inactive') {
      result = result.filter(s => s.status === 'inactive');
    } else if (filter === 'unpaid') {
      result = result.filter(s => s.status !== 'inactive' && studentStats[s.id]?.unpaidCount > 0);
    } else if (filter === 'upcoming') {
      result = result.filter(s => s.status !== 'inactive' && studentStats[s.id]?.hasUpcoming);
    }

    // Sort
    result.sort((a, b) => {
      // Prioritize active students first, inactive students last
      const statusA = a.status === 'inactive' ? 1 : 0;
      const statusB = b.status === 'inactive' ? 1 : 0;
      if (statusA !== statusB) {
        return statusA - statusB;
      }

      if (sortBy === 'nameAsc') {
        const nameA = a.firstName || a.name || '';
        const nameB = b.firstName || b.name || '';
        return nameA.localeCompare(nameB, 'vi-VN');
      } else if (sortBy === 'nameDesc') {
        const nameA = a.firstName || a.name || '';
        const nameB = b.firstName || b.name || '';
        return nameB.localeCompare(nameA, 'vi-VN');
      } else if (sortBy === 'feeDesc') {
        return (b.fee || 0) - (a.fee || 0);
      }
      // order
      if (a.order !== undefined && b.order !== undefined) {
        return a.order - b.order;
      }
      return 0;
    });

    return result;
  }, [students, studentStats, searchQuery, filter, sortBy]);

  const paginatedStudents = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredAndSortedStudents.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredAndSortedStudents, currentPage, itemsPerPage]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSortedStudents.length / itemsPerPage));

  const toggleStudentStatus = (student: Student) => {
    const newStatus = student.status === 'inactive' ? 'active' : 'inactive';
    onUpdate({ ...student, status: newStatus });
  };

  const onDragEnd = (result: DropResult) => {
    if (!result.destination || filter !== 'active' || sortBy !== 'order' || searchQuery) return;

    const sourceIndex = result.source.index;
    const destinationIndex = result.destination.index;
    if (sourceIndex === destinationIndex) return;

    const offset = (currentPage - 1) * itemsPerPage;
    const globalSourceIndex = sourceIndex + offset;
    const globalDestinationIndex = destinationIndex + offset;

    const newStudents = [...filteredAndSortedStudents];
    const [reorderedItem] = newStudents.splice(globalSourceIndex, 1);
    newStudents.splice(globalDestinationIndex, 0, reorderedItem);

    newStudents.forEach((student, index) => {
      if (student.order !== index) {
        onUpdate({ ...student, order: index });
      }
    });
  };

  // Status editable badge wrapper
  const StatusBadgeItem = ({ student }: { student: Student }) => (
    <div onClick={(e) => e.stopPropagation()}>
      <Select
        value={student.status || 'active'}
        onChange={(e) => onUpdate({ ...student, status: e.target.value as 'active' | 'inactive' })}
        className={`text-xs font-semibold rounded-full px-3 py-1 cursor-pointer border-0 ring-1 focus:ring-2 focus:ring-sky-500 text-center h-auto pr-6 ${
          student.status === 'inactive' 
          ? 'bg-gray-100 text-gray-600 ring-gray-200 hover:bg-gray-200' 
          : 'bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100'
        }`}
      >
        <option value="active">Active</option>
        <option value="inactive">Inactive</option>
      </Select>
    </div>
  );

  const cardVariants = {
    hidden: { opacity: 0, y: 16, scale: 0.97 },
    visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] as any } }
  };

  const renderGridItem = (student: Student, index: number) => {
    // Extract a color from getAvatarColor for the ribbon (e.g., from "bg-sky-50 text-sky-900" to "bg-sky-500")
    const avatarColorStr = getAvatarColor(student.id, student.targetColor);
    const colorMatch = avatarColorStr.match(/text-([a-z]+)-[0-9]+/);
    const themeColor = colorMatch ? colorMatch[1] : 'sky';

    return (
      <motion.div 
        key={student.id}
        layout
        variants={cardVariants}
        exit={{ opacity: 0, scale: 0.95 }}
        whileHover={{ y: -6, transition: { type: "spring", stiffness: 400, damping: 17 } }}
        whileTap={{ scale: 0.985 }}
        className={`bg-white border-2 border-slate-200 border-b-[8px] border-b-slate-300/90 shadow-[0_4px_12px_rgba(0,0,0,0.02)] hover:border-sky-400 hover:border-b-sky-500 hover:shadow-[0_20px_40px_-10px_rgba(56,189,248,0.25)] rounded-[32px] p-6 cursor-pointer group relative overflow-hidden transition-shadow transition-colors duration-300 ${student.status === 'inactive' ? 'opacity-70' : ''}`}
        onClick={() => onSelect(student)}
      >
        {/* Floating gradient circle in top-right */}
        <div className={`absolute top-0 right-0 w-28 h-28 bg-gradient-to-br from-${themeColor}-200/40 to-${themeColor}-100/10 rounded-full -mr-6 -mt-6 transition-all group-hover:scale-110 pointer-events-none blur-sm`}></div>
        
        {/* Left Ribbon */}
        <div className={`absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-${themeColor}-400 to-${themeColor}-600 opacity-80`}></div>
        
        <div className="flex justify-between items-start mb-4 relative z-10 pl-2">
          <div className="relative">
            <div className={`absolute -inset-1 rounded-2xl bg-${themeColor}-100 opacity-0 group-hover:opacity-100 transition-opacity duration-300`}></div>
            <div className={`relative w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-xl transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6 group-hover:shadow-${themeColor}-500/30 ${avatarColorStr}`}>
              {student.firstName ? student.firstName.charAt(0).toUpperCase() : student.name.charAt(0).toUpperCase()}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadgeItem student={student} />
          </div>
        </div>
        <div className="pl-2 relative z-10">
          <h3 className={`font-display font-black text-slate-800 text-lg line-clamp-1 group-hover:text-${themeColor}-600 transition-colors tracking-tight flex items-center gap-2`}>
            {student.firstName && student.lastName ? `${student.lastName} ${student.firstName}` : (student.name || '')}
          </h3>
          <p className="text-sm font-medium text-slate-500 mb-4 flex items-center gap-2">
            {student.role === 'client' ? (
              <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-bold bg-violet-100 text-violet-700 tracking-wider uppercase">Client</span>
            ) : (
              <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-bold bg-sky-100 text-sky-700 tracking-wider uppercase">Student</span>
            )}
            {student.occupation || 'N/A'}
          </p>
          
          <div className="space-y-3 mt-4">
            <div className="flex justify-between items-center text-sm bg-slate-50/50 p-2.5 rounded-xl border border-slate-100/50">
              <span className="text-slate-500 font-semibold flex items-center gap-1.5"><BookOpen className="w-4 h-4 text-slate-400"/> Goal</span>
              <span 
                className={`font-bold px-2.5 py-1 rounded-lg shadow-sm border text-[11px] leading-tight flex items-center gap-1 ${getStudentPastelColor(student.id, student.targetColor).tailwindBg} ${getStudentPastelColor(student.id, student.targetColor).tailwindText} ${getStudentPastelColor(student.id, student.targetColor).tailwindBorder}`}
              >
                {student.goal || 'N/A'}
              </span>
            </div>
            <div className="flex justify-between items-center text-sm px-2">
              <span className="text-slate-500 font-semibold flex items-center gap-1.5"><Wallet className="w-4 h-4 text-emerald-400"/> Fee</span>
              <span className="font-display font-extrabold text-emerald-600">{formatVND(student.fee)}</span>
            </div>
          </div>
          
          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
            <Button 
              variant="secondary"
              size="sm"
              onClick={(e) => { e.stopPropagation(); onEdit(student); }}
              className="bg-white hover:bg-slate-50 shadow-sm border-slate-200 text-slate-600 font-semibold rounded-xl"
            >
              Edit
            </Button>
            <Button 
              variant="danger"
              size="icon"
              onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(student.id); }}
              className="w-8 h-8 rounded-xl opacity-50 hover:opacity-100 transition-opacity"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
        {/* Glare overlay */}
        <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/30 to-white/0 opacity-0 group-hover:opacity-100 group-hover:translate-x-full duration-1000 -skew-x-12 translate-x-[-150%] transition-all pointer-events-none z-20"></div>
      </motion.div>
    );
  };

  const renderListItem = (student: Student, index: number, provided?: any, snapshot?: any) => {
    const isInactive = student.status === 'inactive';
    const rowClass = `group hover:bg-white hover:shadow-[0_4px_24px_rgba(14,165,233,0.06)] transition-all duration-300 relative z-0 hover:z-10 bg-transparent
      ${snapshot && snapshot.isDragging ? 'shadow-lg ring-1 ring-sky-300 bg-white/90' : ''}
      ${isInactive ? 'opacity-70 bg-gray-50/30' : ''}
    `;

    return (
      <tr 
        ref={provided?.innerRef}
        {...provided?.draggableProps}
        className={rowClass}
        onClick={() => onSelect(student)}
      >
        <td className="px-6 py-5 whitespace-nowrap w-12 border-b border-sky-50/50">
          {provided && filter === 'active' && sortBy === 'order' && !searchQuery ? (
            <div {...provided.dragHandleProps} className="cursor-grab active:cursor-grabbing p-1.5 hover:bg-sky-100/80 text-sky-300 hover:text-sky-600 rounded-xl transition-colors inline-flex">
              <GripVertical className="w-5 h-5" />
            </div>
          ) : (
            <div className="w-8"></div> // spacer
          )}
        </td>
        <td className="px-6 py-5 whitespace-nowrap border-b border-sky-50/50">
          <div className="flex items-center gap-4">
            <div className={`w-11 h-11 rounded-[16px] flex items-center justify-center font-bold text-sm transition-transform group-hover:scale-105 duration-300 ${getAvatarColor(student.id, student.targetColor)}`}>
              {student.firstName ? student.firstName.charAt(0).toUpperCase() : student.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="font-extrabold text-sky-950 group-hover:text-sky-700 transition-colors tracking-tight text-[15px] flex items-center gap-2">
                {student.firstName && student.lastName ? `${student.lastName} ${student.firstName}` : (student.name || '')}
                {student.role === 'client' && (
                  <span className="inline-flex px-1.5 py-0.5 rounded text-[9px] font-bold bg-violet-100 text-violet-700 tracking-wider uppercase">Client</span>
                )}
              </div>
              <div className="text-[13px] font-medium text-sky-600/70 mt-0.5">
                {student.occupation || 'N/A'}
              </div>
            </div>
          </div>
        </td>
        <td className="px-6 py-5 whitespace-nowrap border-b border-sky-50/50">
          <div className="flex items-center gap-2">
            <StatusBadgeItem student={student} />
          </div>
        </td>
        <td className="px-6 py-5 whitespace-nowrap border-b border-sky-50/50">
          <span 
            className={`px-3 py-1.5 inline-flex text-[11px] leading-5 font-bold rounded-full border shadow-sm ${getStudentPastelColor(student.id, student.targetColor).tailwindBg} ${getStudentPastelColor(student.id, student.targetColor).tailwindText} ${getStudentPastelColor(student.id, student.targetColor).tailwindBorder}`}
          >
            {student.goal || 'No Goal Set'}
          </span>
        </td>
        <td className="px-6 py-5 whitespace-nowrap text-sm text-sky-950 font-bold border-b border-sky-50/50">
          {formatVND(student.fee)}
        </td>
        <td className="px-6 py-5 whitespace-nowrap text-right border-b border-sky-50/50">
          <div className="flex items-center justify-end gap-2 opacity-100 transition-opacity duration-300">
            <Button 
              variant="ghost"
              size="icon"
              onClick={(e) => { e.stopPropagation(); onEdit(student); }} 
              className="h-9 w-9 text-sky-500 hover:text-sky-600 hover:bg-sky-50 bg-white  border border-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-md transition-all duration-300 rounded-[14px]"
              title="Edit"
            >
              <Edit2 className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon" 
              onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(student.id); }} 
              className="h-9 w-9 text-rose-500 hover:text-rose-600 hover:bg-rose-50 bg-white  border border-white shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-md transition-all duration-300 rounded-[14px]"
              title="Delete"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="p-5 flex flex-col lg:flex-row gap-4 items-center justify-between bg-white border-2 border-slate-200 border-b-[6px] border-b-slate-300/80 shadow-[0_4px_12px_rgba(0,0,0,0.01)] rounded-[24px] z-10 relative">
        <div className="flex w-full lg:w-1/3 relative">
          <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-sky-400" />
          <Input 
            type="text" 
            placeholder="Search students..." 
            value={searchQueryRaw}
            onChange={(e) => setSearchQueryRaw(e.target.value)}
            className="w-full pl-10 pr-4 bg-sky-50/50"
          />
        </div>
        
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <div className="flex items-center bg-sky-50/50 p-1 rounded-xl border border-sky-100">
            <Button 
              variant="ghost"
              size="sm"
              onClick={() => setFilter('all')} 
              className={`px-3 py-1.5 text-sm font-semibold rounded-lg transition-colors h-auto ${filter === 'all' ? 'bg-white shadow-sm text-sky-900 border border-sky-200/50 hover:bg-white' : 'text-sky-600 hover:text-sky-900'}`}
            >
              All
            </Button>
            <Button 
              variant="ghost"
              size="sm"
              onClick={() => setFilter('active')} 
              className={`px-3 py-1.5 text-sm font-semibold rounded-lg transition-colors h-auto ${filter === 'active' ? 'bg-white shadow-sm text-sky-900 border border-sky-200/50 hover:bg-white' : 'text-sky-600 hover:text-sky-900'}`}
            >
              Active
            </Button>
            <Button 
              variant="ghost"
              size="sm"
              onClick={() => setFilter('unpaid')} 
              className={`px-3 py-1.5 text-sm font-semibold rounded-lg transition-colors h-auto ${filter === 'unpaid' ? 'bg-white shadow-sm text-sky-900 border border-sky-200/50 hover:bg-white' : 'text-sky-600 hover:text-sky-900'}`}
            >
              Unpaid
            </Button>
          </div>

          <div className="h-6 w-px bg-sky-200 hidden sm:block"></div>

          <Select 
            value={sortBy} 
            onChange={(e) => setSortBy(e.target.value as any)}
            className="w-auto truncate"
          >
            <option value="order">Custom Sort</option>
            <option value="nameAsc">Name (A-Z)</option>
            <option value="nameDesc">Name (Z-A)</option>
            <option value="feeDesc">Fee (High-Low)</option>
          </Select>

          <div className="flex items-center bg-sky-50/50 p-1 rounded-xl border border-sky-100 hidden sm:flex">
            <Button 
              variant="ghost"
              size="icon"
              onClick={() => setViewMode('list')} 
              className={`p-1.5 rounded-lg transition-colors h-8 w-8 ${viewMode === 'list' ? 'bg-white shadow-sm text-sky-700 hover:bg-white' : 'text-sky-400 hover:text-sky-700'}`}
              title="List"
            >
              <List className="w-5 h-5" />
            </Button>
            <Button 
              variant="ghost"
              size="icon"
              onClick={() => setViewMode('grid')} 
              className={`p-1.5 rounded-lg transition-colors h-8 w-8 ${viewMode === 'grid' ? 'bg-white shadow-sm text-sky-700 hover:bg-white' : 'text-sky-400 hover:text-sky-700'}`}
              title="Grid"
            >
              <LayoutGrid className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <AnimatePresence mode="wait">
        {filteredAndSortedStudents.length === 0 ? (
          <motion.div 
            key="empty"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="bg-white rounded-3xl border border-sky-100 p-12 flex flex-col items-center justify-center text-center shadow-sm"
          >
            <div className="w-24 h-24 bg-sky-50 rounded-full flex items-center justify-center mb-6">
              <Search className="w-10 h-10 text-sky-300" />
            </div>
            <h3 className="text-xl font-bold text-sky-900 mb-2">No students found</h3>
            <p className="text-sky-600 max-w-md">
              No students match your current search/filter. Please change the filter or add a new student.
            </p>
          </motion.div>
        ) : (
          viewMode === 'grid' ? (
            <motion.div 
              key="grid"
              variants={{
                hidden: {},
                visible: { transition: { staggerChildren: 0.05 } }
              }}
              initial="hidden"
              animate="visible"
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            >
              {paginatedStudents.map((student, index) => renderGridItem(student, index))}
            </motion.div>
          ) : (
            <motion.div 
              key="list"
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white border-2 border-slate-200 border-b-[10px] border-b-slate-300/90 shadow-[0_8px_24px_rgba(0,0,0,0.02)] rounded-[32px] overflow-hidden relative"
            >
              <div className="bg-noise rounded-[32px]"></div>
              <div className="overflow-x-auto relative z-10">
                <table className="min-w-full border-collapse">
                  <thead className="bg-white border-b border-sky-100/50  sticky top-0 z-10">
                    <tr>
                      <th scope="col" className="w-10 px-6 py-5"></th>
                      <th scope="col" className="px-6 py-5 text-left text-[0.7rem] font-bold text-sky-600/80 uppercase tracking-widest">Student</th>
                      <th scope="col" className="px-6 py-5 text-left text-[0.7rem] font-bold text-sky-600/80 uppercase tracking-widest">Status</th>
                      <th scope="col" className="px-6 py-5 text-left text-[0.7rem] font-bold text-sky-600/80 uppercase tracking-widest">Goal</th>
                      <th scope="col" className="px-6 py-5 text-left text-[0.7rem] font-bold text-sky-600/80 uppercase tracking-widest">Fee/Session</th>
                      <th scope="col" className="relative px-6 py-5"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  {filter === 'active' && sortBy === 'order' && !searchQuery ? (
                    <DragDropContext onDragEnd={onDragEnd}>
                      <Droppable droppableId="student-list">
                        {(provided) => (
                          <tbody {...provided.droppableProps} ref={provided.innerRef}>
                            {paginatedStudents.map((student, index) => {
                              const DraggableComponent = Draggable as any;
                              return (
                                <DraggableComponent key={student.id} draggableId={student.id} index={index}>
                                  {(p: any, s: any) => renderListItem(student, index, p, s)}
                                </DraggableComponent>
                              );
                            })}
                            {provided.placeholder}
                          </tbody>
                        )}
                      </Droppable>
                    </DragDropContext>
                  ) : (
                    <tbody>
                      {paginatedStudents.map((student, index) => (
                        <React.Fragment key={student.id}>
                          {renderListItem(student, index)}
                        </React.Fragment>
                      ))}
                    </tbody>
                  )}
                </table>
              </div>
            </motion.div>
          )
        )}
      </AnimatePresence>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white/80 backdrop-blur-xl  border border-white p-4 rounded-2xl shadow-sm mt-4">
          <p className="text-sm font-medium text-sky-900/60">
            Showing <span className="font-semibold text-sky-900">{paginatedStudents.length}</span> / <span className="font-semibold text-sky-900">{filteredAndSortedStudents.length}</span> students
          </p>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="h-9 w-9 p-0 rounded-xl"
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
            
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <Button
                key={page}
                variant={currentPage === page ? 'default' : 'ghost'}
                onClick={() => setCurrentPage(page)}
                className={`h-9 w-9 p-0 rounded-xl text-sm font-bold transition-all ${
                  currentPage === page 
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'text-sky-700 hover:bg-sky-50'
                }`}
              >
                {page}
              </Button>
            ))}

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="h-9 w-9 p-0 rounded-xl"
            >
              <ChevronRight className="w-5 h-5" />
            </Button>
          </div>
        </div>
      )}

      <Modal
        isOpen={!!confirmDeleteId}
        onClose={() => setConfirmDeleteId(null)}
        maxWidth="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmDeleteId(null)} className="flex-1">
              Cancel
            </Button>
            <Button 
              variant="danger" 
              onClick={() => {
                if (confirmDeleteId) {
                  onDelete(confirmDeleteId);
                  soundEffects.playDelete();
                }
                setConfirmDeleteId(null);
              }}
              className="flex-1"
            >
              Delete
            </Button>
          </>
        }
      >
      <div className="flex flex-col items-center pt-2">
          <div className="flex items-center justify-center w-12 h-12 rounded-full bg-rose-100 mb-4">
            <AlertTriangle className="w-6 h-6 text-rose-600" />
          </div>
          <h3 className="text-xl font-bold text-sky-950 text-center mb-2">Confirm Deletion</h3>
          <p className="text-sky-700/80 text-center text-sm">
            Are you sure you want to delete this student? This action cannot be undone and will delete all related class and payment history.
          </p>
        </div>
      </Modal>
    </div>
  );
}