// pages/index/index.js
const app = getApp();

Page({
  data: {
    // 基础数据
    currentTableNum: 1,
    currentTableId: 'table_1',
    currentGroupName: '',
    displayGroupName: '',
    categoryInfo: '',
    currentCategory: {},
    
    // 学生数据
    students: [],
    scoreStudents: [],
    selectedStudent: null,
    selectedScoreStudent: null,
    
    // 输入数据
    tableNumInput: '1',
    studentIdsInput: '',
    namesInput: '',
    newGroupNameInput: '',
    newStudentNameInput: '',
    newNinePrefix: '九班默写',
    newTenPrefix: '十班默写',
    newFullScoreInput: '100',
    scoreInput: '',
    newScoreInput: '',
    
    // 统计
    doneCount: 0,
    totalCount: 0,
    fullScore: 100,
    averageScore: 0,
    maxScore: 0,
    minScore: 0,
    
    // 模态框状态
    showFirstPrefixModal: false,
    showNameModal: false,
    showGroupModal: false,
    showEditStudentModal: false,
    showPrefixModal: false,
    showFullScoreModal: false,
    showSetScoreModal: false,
    showConfirmModal: false,
    
    // 选项卡状态
    activeTab: 'recite',
    
    // 编辑下拉菜单状态
    showEditDropdown: false,
    
    // 确认框相关
    confirmMessage: '',
    confirmCallback: null,
    
    // 常量
    TOTAL_STUDENTS: app.globalData.TOTAL_STUDENTS,
    TOTAL_TABLES: app.globalData.TOTAL_TABLES,
    groupCategories: app.globalData.GROUP_CATEGORIES
  },

  onLoad() {
    // 检查是否是第一次使用
    const isFirstUse = wx.getStorageSync('isFirstUse');
    if (!isFirstUse) {
      this.setData({
        showFirstPrefixModal: true
      });
    } else {
      this.loadTable(1);
    }
    
    // 加载满分设置
    const savedFullScore = wx.getStorageSync('fullScore');
    if (savedFullScore) {
      this.setData({ fullScore: savedFullScore });
    }
    
    // 加载前缀设置
    const savedPrefixes = wx.getStorageSync('classPrefixes');
    if (savedPrefixes) {
      this.setData({
        newNinePrefix: savedPrefixes.nine || '九班默写',
        newTenPrefix: savedPrefixes.ten || '十班默写'
      });
    }
  },

  onShow() {
    this.setData({ showEditDropdown: false });
  },

  // 保存首次使用的前缀设置
  saveFirstPrefix() {
    const ninePrefix = this.data.newNinePrefix.trim() || '九班默写';
    const tenPrefix = this.data.newTenPrefix.trim() || '十班默写';
    
    // 保存到本地存储
    wx.setStorageSync('classPrefixes', {
      nine: ninePrefix,
      ten: tenPrefix
    });
    
    // 标记为已使用
    wx.setStorageSync('isFirstUse', true);
    
    // 更新全局分类
    const newCategories = [
      { prefix: "", name: "自由组", range: [1, 10], hasPrefix: false, type: "free" },
      { prefix: ninePrefix, name: ninePrefix, range: [11, 20], hasPrefix: true, type: "memorize" },
      { prefix: "", name: "自由组", range: [21, 30], hasPrefix: false, type: "free" },
      { prefix: tenPrefix, name: tenPrefix, range: [31, 40], hasPrefix: true, type: "memorize" }
    ];
    
    // 更新全局数据
    app.globalData.GROUP_CATEGORIES = newCategories;
    this.setData({
      groupCategories: newCategories,
      showFirstPrefixModal: false
    });
    
    // 重新加载表格
    this.loadTable(1);
  },

  // 编辑按钮点击事件
  onEditButtonTap(e) {
    this.setData({
      showEditDropdown: !this.data.showEditDropdown
    });
  },

  // 下拉菜单项点击事件
  onDropdownItemTap(e) {
    const action = e.currentTarget.dataset.action;
    
    this.setData({ showEditDropdown: false });
    
    setTimeout(() => {
      switch(action) {
        case 'editStudent':
          this.handleEditStudent();
          break;
        case 'batchName':
          this.handleBatchName();
          break;
        case 'groupName':
          this.handleGroupName();
          break;
        case 'prefix':
          this.handlePrefix();
          break;
        case 'fullScore':
          this.handleFullScore();
          break;
        case 'clearGroup':
          this.handleClearGroup();
          break;
      }
    }, 50);
  },

  // 处理编辑学生
  handleEditStudent() {
    if (this.data.activeTab === 'recite') {
      if (!this.data.selectedStudent) {
        wx.showToast({
          title: '请先选择学生',
          icon: 'none'
        });
        return;
      }
      
      this.setData({
        newStudentNameInput: this.data.selectedStudent.name,
        showEditStudentModal: true
      });
    } else {
      if (!this.data.selectedScoreStudent) {
        wx.showToast({
          title: '请先选择学生',
          icon: 'none'
        });
        return;
      }
      
      this.setData({
        newStudentNameInput: this.data.selectedScoreStudent.name,
        showEditStudentModal: true
      });
    }
  },

  // 处理批量改名
  handleBatchName() {
    const names = this.data.students.map(s => s.name).join(', ');
    this.setData({
      namesInput: names,
      showNameModal: true
    });
  },

  // 处理修改组名
  handleGroupName() {
    this.setData({ showGroupModal: true });
  },

  // 处理修改前缀
  handlePrefix() {
    this.setData({ showPrefixModal: true });
  },

  // 处理修改满分
  handleFullScore() {
    this.setData({
      newFullScoreInput: this.data.fullScore.toString(),
      showFullScoreModal: true
    });
  },

  // 处理清空本组
  handleClearGroup() {
    wx.showModal({
      title: '确认清空',
      content: '确定要清空本组所有已过记录吗？',
      success: (res) => {
        if (res.confirm) {
          this.clearCurrentGroup();
        }
      }
    });
  },

  // 关闭下拉菜单
  closeEditDropdown() {
    this.setData({ showEditDropdown: false });
  },

  // 切换选项卡
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({ 
      activeTab: tab,
      // 切换选项卡时清空选择状态
      selectedStudent: null,
      selectedScoreStudent: null,
      studentIdsInput: '',
      scoreInput: '',
      showEditDropdown: false
    });
  },

  // 批量设置分数
  batchSetScore() {
    const ids = this.data.studentIdsInput.split(/[,，\s]+/).filter(id => id.trim());
    const score = parseFloat(this.data.scoreInput) || 0;
    
    if (ids.length === 0) {
      wx.showToast({
        title: '请输入学生编号',
        icon: 'none'
      });
      return;
    }
    
    if (score < 0) {
      wx.showToast({
        title: '分数不能为负数',
        icon: 'none'
      });
      return;
    }
    
    const scoreStudents = [...this.data.scoreStudents];
    const students = [...this.data.students];
    let successCount = 0;
    
    ids.forEach(idStr => {
      const index = parseInt(idStr) - 1;
      if (index >= 0 && index < scoreStudents.length) {
        scoreStudents[index].score = score;
        successCount++;
        
        // 检查是否达到满分，自动标记为已过
        if (score >= this.data.fullScore) {
          const studentId = scoreStudents[index].id;
          const studentIndex = students.findIndex(s => s.id === studentId);
          
          if (studentIndex !== -1 && students[studentIndex].status !== '已过') {
            students[studentIndex].status = '已过';
          }
        }
      }
    });
    
    // 保存分数数据
    const scoreTableId = `score_table_${this.data.currentTableNum}`;
    wx.setStorageSync(scoreTableId, {
      students: scoreStudents,
      updatedAt: new Date().toISOString(),
      tableNum: this.data.currentTableNum
    });
    
    // 保存默写数据（如果有修改）
    const anyChanged = successCount > 0;
    if (anyChanged) {
      const tableId = `table_${this.data.currentTableNum}`;
      const savedData = wx.getStorageSync(tableId);
      
      if (savedData) {
        savedData.students = students;
        wx.setStorageSync(tableId, savedData);
      }
    }
    
    // 更新统计数据
    const doneCount = students.filter(s => s.status === '已过').length;
    this.calculateScoreStats(scoreStudents);
    
    this.setData({
      scoreStudents: scoreStudents,
      students: students,
      doneCount: doneCount,
      studentIdsInput: '',
      scoreInput: ''
    });
    
    wx.showToast({
      title: `成功为 ${successCount} 名学生设置分数`,
      icon: 'success'
    });
  },

  // 显示设置分数模态框
  showSetScoreModal() {
    if (!this.data.selectedScoreStudent) {
      wx.showToast({
        title: '请先选择学生',
        icon: 'none'
      });
      return;
    }
    
    this.setData({
      newScoreInput: this.data.selectedScoreStudent.score.toString(),
      showSetScoreModal: true
    });
  },

  // 保存单个学生分数
  saveScore() {
    const newScore = parseFloat(this.data.newScoreInput) || 0;
    
    if (newScore < 0) {
      wx.showToast({
        title: '分数不能为负数',
        icon: 'none'
      });
      return;
    }
    
    if (!this.data.selectedScoreStudent) {
      wx.showToast({
        title: '未选择学生',
        icon: 'none'
      });
      return;
    }
    
    const scoreStudents = [...this.data.scoreStudents];
    const students = [...this.data.students];
    
    const index = scoreStudents.findIndex(s => s.id === this.data.selectedScoreStudent.id);
    
    if (index !== -1) {
      scoreStudents[index].score = newScore;
      
      // 检查是否达到满分，自动标记为已过
      if (newScore >= this.data.fullScore) {
        const studentIndex = students.findIndex(s => s.id === this.data.selectedScoreStudent.id);
        
        if (studentIndex !== -1 && students[studentIndex].status !== '已过') {
          students[studentIndex].status = '已过';
          
          // 更新选中学生状态显示
          if (this.data.selectedStudent && this.data.selectedStudent.id === this.data.selectedScoreStudent.id) {
            this.setData({
              selectedStudent: {
                ...this.data.selectedStudent,
                status: '已过'
              }
            });
          }
        }
      }
      
      // 保存分数数据
      const scoreTableId = `score_table_${this.data.currentTableNum}`;
      wx.setStorageSync(scoreTableId, {
        students: scoreStudents,
        updatedAt: new Date().toISOString(),
        tableNum: this.data.currentTableNum
      });
      
      // 保存默写数据（如果有修改）
      const tableId = `table_${this.data.currentTableNum}`;
      const savedData = wx.getStorageSync(tableId);
      
      if (savedData) {
        savedData.students = students;
        wx.setStorageSync(tableId, savedData);
      }
      
      // 更新统计数据
      const doneCount = students.filter(s => s.status === '已过').length;
      this.calculateScoreStats(scoreStudents);
      
      // 更新选中学生信息
      this.setData({
        scoreStudents: scoreStudents,
        students: students,
        doneCount: doneCount,
        selectedScoreStudent: {
          ...this.data.selectedScoreStudent,
          score: newScore
        },
        showSetScoreModal: false,
        newScoreInput: ''
      });
      
      wx.showToast({
        title: '分数已更新',
        icon: 'success'
      });
    }
  },

  // 批量标记为已过（默写统计表格专用）
  batchMarkDone() {
    const ids = this.data.studentIdsInput.split(/[,，\s]+/).filter(id => id.trim());
    
    if (ids.length === 0) {
      wx.showToast({
        title: '请输入学生编号',
        icon: 'none'
      });
      return;
    }
    
    const students = [...this.data.students];
    let successCount = 0;
    
    ids.forEach(idStr => {
      const index = parseInt(idStr) - 1;
      if (index >= 0 && index < students.length) {
        students[index].status = '已过';
        successCount++;
      }
    });
    
    this.saveData(students);
    
    this.setData({
      studentIdsInput: '',
      showEditDropdown: false
    });
    
    wx.showToast({
      title: `成功标记 ${successCount} 名学生`,
      icon: 'success'
    });
  },

  // 批量分数输入
  onScoreInputBatch(e) {
    this.setData({ scoreInput: e.detail.value });
  },

  // 单个分数输入
  onNewScoreInput(e) {
    this.setData({ newScoreInput: e.detail.value });
  },

  // 加载表格数据
  loadTable(tableNum) {
    if (!tableNum) {
      tableNum = parseInt(this.data.tableNumInput);
    }
    
    if (tableNum < 1 || tableNum > this.data.TOTAL_TABLES) {
      wx.showToast({
        title: `编号必须在1-${this.data.TOTAL_TABLES}之间`,
        icon: 'none'
      });
      return;
    }
    
    const tableId = `table_${tableNum}`;
    const savedData = wx.getStorageSync(tableId);
    const category = app.getCategoryInfo(tableNum);
    
    let students, groupName;
    
    if (savedData) {
      students = savedData.students;
      groupName = savedData.groupName;
    } else {
      // 初始化默认数据
      students = [];
      for (let i = 0; i < this.data.TOTAL_STUDENTS; i++) {
        students.push({
          id: `stu_${i}`,
          name: `学生${i+1}`,
          status: '未过'
        });
      }
      groupName = app.getFullGroupName(tableNum);
    }
    
    // 加载分数数据
    const scoreTableId = `score_table_${tableNum}`;
    const savedScoreData = wx.getStorageSync(scoreTableId);
    let scoreStudents;
    
    if (savedScoreData) {
      scoreStudents = savedScoreData.students;
    } else {
      // 初始化默认分数数据
      scoreStudents = students.map((student, index) => ({
        id: student.id,
        name: student.name,
        score: 0
      }));
    }
    
    // 计算显示用组名（去掉前缀）
    let displayName = groupName;
    if (category.hasPrefix && groupName.startsWith(category.prefix)) {
      displayName = groupName.replace(`${category.prefix} - `, '');
    }
    
    // 更新统计数据
    const doneCount = students.filter(s => s.status === '已过').length;
    
    // 计算分数统计
    this.calculateScoreStats(scoreStudents);
    
    this.setData({
      currentTableNum: tableNum,
      currentTableId: tableId,
      currentGroupName: groupName,
      displayGroupName: displayName,
      currentCategory: category,
      categoryInfo: `${category.name} (${category.range[0]}-${category.range[1]}组)`,
      students: students,
      scoreStudents: scoreStudents,
      doneCount: doneCount,
      totalCount: students.length,
      tableNumInput: tableNum.toString(),
      newGroupNameInput: displayName,
      selectedStudent: null,
      selectedScoreStudent: null,
      showEditDropdown: false
    });
  },

  // 计算分数统计
  calculateScoreStats(scoreStudents) {
    if (!scoreStudents || scoreStudents.length === 0) {
      this.setData({
        averageScore: 0,
        maxScore: 0,
        minScore: 0
      });
      return;
    }
    
    const scores = scoreStudents.map(s => s.score || 0).filter(score => !isNaN(score));
    
    if (scores.length === 0) {
      this.setData({
        averageScore: 0,
        maxScore: 0,
        minScore: 0
      });
      return;
    }
    
    const sum = scores.reduce((a, b) => a + b, 0);
    const average = sum / scores.length;
    const max = Math.max(...scores);
    const min = Math.min(...scores);
    
    this.setData({
      averageScore: average,
      maxScore: max,
      minScore: min
    });
  },

  // 表格编号输入
  onTableNumInput(e) {
    this.setData({ 
      tableNumInput: e.detail.value,
      showEditDropdown: false 
    });
  },

  // 学生编号输入
  onStudentIdsInput(e) {
    this.setData({ studentIdsInput: e.detail.value });
  },

  // 前缀输入处理
  onNewNinePrefixInput(e) {
    this.setData({ newNinePrefix: e.detail.value });
  },

  onNewTenPrefixInput(e) {
    this.setData({ newTenPrefix: e.detail.value });
  },

  onNewFullScoreInput(e) {
    this.setData({ newFullScoreInput: e.detail.value });
  },

  // 选择学生
  selectStudent(e) {
    const index = e.currentTarget.dataset.index;
    const student = this.data.students[index];
    
    this.setData({
      selectedStudent: {
        ...student,
        num: index + 1
      },
      selectedScoreStudent: null,
      showEditDropdown: false
    });
  },

  // 选择分数学生
  selectScoreStudent(e) {
    const index = e.currentTarget.dataset.index;
    const student = this.data.scoreStudents[index];
    
    this.setData({
      selectedScoreStudent: {
        ...student,
        num: index + 1
      },
      selectedStudent: null,
      showEditDropdown: false
    });
  },

  // 切换状态
  toggleStatus(e) {
    e.stopPropagation();
    const id = e.currentTarget.dataset.id;
    const students = [...this.data.students];
    const index = students.findIndex(s => s.id === id);
    
    if (index !== -1) {
      students[index].status = students[index].status === '未过' ? '已过' : '未过';
      this.saveData(students);
    }
    
    this.setData({ showEditDropdown: false });
  },

  // 标记选中学生
  markSelectedAsDone() {
    this.markSelectedAs('已过');
  },

  markSelectedAsNotDone() {
    this.markSelectedAs('未过');
  },

  markSelectedAs(status) {
    if (!this.data.selectedStudent) {
      wx.showToast({
        title: '请先选择学生',
        icon: 'none'
      });
      return;
    }
    
    const students = [...this.data.students];
    const index = students.findIndex(s => s.id === this.data.selectedStudent.id);
    
    if (index !== -1) {
      students[index].status = status;
      this.saveData(students);
    }
    
    this.setData({ showEditDropdown: false });
  },

  // 保存数据
  saveData(students) {
    const doneCount = students.filter(s => s.status === '已过').length;
    
    const data = {
      groupName: this.data.currentGroupName,
      students: students,
      updatedAt: new Date().toISOString(),
      tableNum: this.data.currentTableNum
    };
    
    wx.setStorageSync(this.data.currentTableId, data);
    
    this.setData({
      students: students,
      doneCount: doneCount
    });
  },

  // 分类切换
  switchCategory(e) {
    const start = e.currentTarget.dataset.start;
    this.setData({ 
      tableNumInput: start.toString(),
      showEditDropdown: false 
    });
    this.loadTable(start);
  },

  // 保存前缀
  savePrefix() {
    const ninePrefix = this.data.newNinePrefix.trim() || '九班默写';
    const tenPrefix = this.data.newTenPrefix.trim() || '十班默写';
    
    // 保存到本地存储
    wx.setStorageSync('classPrefixes', {
      nine: ninePrefix,
      ten: tenPrefix
    });
    
    // 更新全局分类
    const newCategories = [
      { prefix: "", name: "自由组", range: [1, 10], hasPrefix: false, type: "free" },
      { prefix: ninePrefix, name: ninePrefix, range: [11, 20], hasPrefix: true, type: "memorize" },
      { prefix: "", name: "自由组", range: [21, 30], hasPrefix: false, type: "free" },
      { prefix: tenPrefix, name: tenPrefix, range: [31, 40], hasPrefix: true, type: "memorize" }
    ];
    
    // 更新全局数据
    app.globalData.GROUP_CATEGORIES = newCategories;
    this.setData({
      groupCategories: newCategories,
      showPrefixModal: false
    });
    
    // 重新加载当前表格
    this.loadTable(this.data.currentTableNum);
    
    wx.showToast({
      title: '前缀设置已更新',
      icon: 'success'
    });
  },

  // 保存满分
  saveFullScore() {
    const newFullScore = parseInt(this.data.newFullScoreInput) || 100;
    
    if (newFullScore <= 0) {
      wx.showToast({
        title: '满分必须大于0',
        icon: 'none'
      });
      return;
    }
    
    // 保存到本地存储
    wx.setStorageSync('fullScore', newFullScore);
    
    // 检查分数表，标记达到新满分的学生为已过
    const tableId = `table_${this.data.currentTableNum}`;
    const scoreTableId = `score_table_${this.data.currentTableNum}`;
    const savedData = wx.getStorageSync(tableId);
    const savedScoreData = wx.getStorageSync(scoreTableId);
    
    if (savedData && savedScoreData) {
      let students = [...savedData.students];
      const scoreStudents = savedScoreData.students;
      
      let changed = false;
      scoreStudents.forEach((scoreStudent, index) => {
        if (scoreStudent.score >= newFullScore) {
          const student = students.find(s => s.id === scoreStudent.id);
          if (student && student.status !== '已过') {
            student.status = '已过';
            changed = true;
          }
        }
      });
      
      if (changed) {
        // 保存更新后的数据
        wx.setStorageSync(tableId, {
          ...savedData,
          students: students
        });
        
        // 重新加载数据
        this.loadTable(this.data.currentTableNum);
      }
    }
    
    this.setData({
      fullScore: newFullScore,
      showFullScoreModal: false
    });
    
    wx.showToast({
      title: `满分已更新为${newFullScore}分`,
      icon: 'success'
    });
  },

  clearCurrentGroup() {
    const students = [...this.data.students].map(student => ({
      ...student,
      status: '未过'
    }));
    
    // 同时清空分数数据
    const scoreStudents = [...this.data.scoreStudents].map(student => ({
      ...student,
      score: 0
    }));
    
    this.saveData(students);
    
    // 保存分数数据
    const scoreTableId = `score_table_${this.data.currentTableNum}`;
    wx.setStorageSync(scoreTableId, {
      students: scoreStudents,
      updatedAt: new Date().toISOString(),
      tableNum: this.data.currentTableNum
    });
    
    // 重新计算统计
    this.calculateScoreStats(scoreStudents);
    
    wx.showToast({
      title: '本组数据已清空',
      icon: 'success'
    });
    
    this.setData({
      scoreStudents: scoreStudents,
      students: students,
      doneCount: 0,
      selectedStudent: null,
      selectedScoreStudent: null
    });
  },

  // 输入处理
  onNamesInput(e) {
    this.setData({ namesInput: e.detail.value });
  },

  onNewGroupNameInput(e) {
    this.setData({ newGroupNameInput: e.detail.value });
  },

  onNewStudentNameInput(e) {
    this.setData({ newStudentNameInput: e.detail.value });
  },

  // 保存新名字
  saveNewNames() {
    const names = this.data.namesInput.split(',').map(name => name.trim()).filter(name => name);
    
    if (names.length !== this.data.TOTAL_STUDENTS) {
      wx.showToast({
        title: `需要 ${this.data.TOTAL_STUDENTS} 个名字`,
        icon: 'none'
      });
      return;
    }
    
    const students = [...this.data.students];
    const scoreStudents = [...this.data.scoreStudents];
    
    students.forEach((student, index) => {
      if (names[index]) {
        student.name = names[index];
      }
    });
    
    scoreStudents.forEach((student, index) => {
      if (names[index]) {
        student.name = names[index];
      }
    });
    
    // 保存默写数据
    this.saveData(students);
    
    // 保存分数数据
    const scoreTableId = `score_table_${this.data.currentTableNum}`;
    wx.setStorageSync(scoreTableId, {
      students: scoreStudents,
      updatedAt: new Date().toISOString(),
      tableNum: this.data.currentTableNum
    });
    
    this.setData({
      scoreStudents: scoreStudents
    });
    
    this.closeModals();
    wx.showToast({
      title: '名字更新成功',
      icon: 'success'
    });
  },

  // 保存新组名
  saveNewGroupName() {
    const customName = this.data.newGroupNameInput.trim();
    if (!customName) {
      wx.showToast({
        title: '请输入组别名',
        icon: 'none'
      });
      return;
    }
    
    const newGroupName = app.getFullGroupName(this.data.currentTableNum, customName);
    const students = [...this.data.students];
    
    // 更新存储
    const data = {
      groupName: newGroupName,
      students: students,
      updatedAt: new Date().toISOString(),
      tableNum: this.data.currentTableNum
    };
    
    wx.setStorageSync(this.data.currentTableId, data);
    
    // 计算显示名
    let displayName = newGroupName;
    if (this.data.currentCategory.hasPrefix && newGroupName.startsWith(this.data.currentCategory.prefix)) {
      displayName = newGroupName.replace(`${this.data.currentCategory.prefix} - `, '');
    }
    
    this.setData({
      currentGroupName: newGroupName,
      displayGroupName: displayName,
      showGroupModal: false
    });
    
    wx.showToast({
      title: '组名更新成功',
      icon: 'success'
    });
  },

  // 保存学生姓名
  saveStudentName() {
    const newName = this.data.newStudentNameInput.trim();
    if (!newName) {
      wx.showToast({
        title: '请输入新姓名',
        icon: 'none'
      });
      return;
    }
    
    let index = -1;
    const students = [...this.data.students];
    const scoreStudents = [...this.data.scoreStudents];
    
    if (this.data.activeTab === 'recite' && this.data.selectedStudent) {
      index = students.findIndex(s => s.id === this.data.selectedStudent.id);
    } else if (this.data.activeTab === 'score' && this.data.selectedScoreStudent) {
      index = scoreStudents.findIndex(s => s.id === this.data.selectedScoreStudent.id);
    }
    
    if (index !== -1) {
      // 更新两个表格中的学生姓名
      if (students[index]) {
        students[index].name = newName;
      }
      if (scoreStudents[index]) {
        scoreStudents[index].name = newName;
      }
      
      // 保存默写数据
      this.saveData(students);
      
      // 保存分数数据
      const scoreTableId = `score_table_${this.data.currentTableNum}`;
      wx.setStorageSync(scoreTableId, {
        students: scoreStudents,
        updatedAt: new Date().toISOString(),
        tableNum: this.data.currentTableNum
      });
      
      // 更新选中学生信息
      if (this.data.activeTab === 'recite' && this.data.selectedStudent) {
        this.setData({
          selectedStudent: {
            ...this.data.selectedStudent,
            name: newName
          },
          scoreStudents: scoreStudents,
          showEditStudentModal: false
        });
      } else if (this.data.activeTab === 'score' && this.data.selectedScoreStudent) {
        this.setData({
          selectedScoreStudent: {
            ...this.data.selectedScoreStudent,
            name: newName
          },
          scoreStudents: scoreStudents,
          showEditStudentModal: false
        });
      }
      
      wx.showToast({
        title: '姓名修改成功',
        icon: 'success'
      });
    }
  },

  // 导出功能
  exportCurrentGroup() {
    wx.showModal({
      title: '确认导出',
      content: '确定要导出本组数据吗？',
      success: (res) => {
        if (res.confirm) {
          this.exportToExcel([this.getCurrentGroupData()], `${this.data.currentGroupName}.xlsx`);
        }
      }
    });
    this.setData({ showEditDropdown: false });
  },

  exportAllGroups() {
    wx.showModal({
      title: '确认导出',
      content: '这将导出全部40组数据，确定要继续吗？',
      success: (res) => {
        if (res.confirm) {
          const allData = [];
          for (let i = 1; i <= this.data.TOTAL_TABLES; i++) {
            const data = this.getGroupData(i);
            if (data) allData.push(data);
          }
          this.exportToExcel(allData, `全部${this.data.TOTAL_TABLES}组统计.xlsx`);
        }
      }
    });
    this.setData({ showEditDropdown: false });
  },

  exportByCategory() {
    const allData = [];
    this.data.groupCategories.forEach(category => {
      for (let i = category.range[0]; i <= category.range[1]; i++) {
        const data = this.getGroupData(i);
        if (data) allData.push(data);
      }
    });
    this.exportToExcel(allData, `按分类导出.xlsx`);
    this.setData({ showEditDropdown: false });
  },

  // 获取组数据
  getCurrentGroupData() {
    const category = this.data.currentCategory;
    const doneCount = this.data.doneCount;
    const completionRate = ((doneCount / this.data.totalCount) * 100).toFixed(1) + '%';
    
    return {
      category: category.name,
      groupName: this.data.currentGroupName,
      tableNum: this.data.currentTableNum,
      students: this.data.students,
      scoreStudents: this.data.scoreStudents,
      stats: {
        done: doneCount,
        total: this.data.totalCount,
        rate: completionRate,
        averageScore: this.data.averageScore.toFixed(1),
        maxScore: this.data.maxScore,
        minScore: this.data.minScore,
        fullScore: this.data.fullScore
      }
    };
  },

  getGroupData(tableNum) {
    const saved = wx.getStorageSync(`table_${tableNum}`);
    const savedScore = wx.getStorageSync(`score_table_${tableNum}`);
    
    if (!saved) return null;
    
    const category = app.getCategoryInfo(tableNum);
    const doneCount = saved.students.filter(s => s.status === '已过').length;
    const totalCount = saved.students.length;
    const completionRate = totalCount > 0 ? 
      ((doneCount / totalCount) * 100).toFixed(1) + '%' : '0%';
    
    // 计算分数统计
    let averageScore = 0;
    let maxScore = 0;
    let minScore = 0;
    
    if (savedScore && savedScore.students) {
      const scores = savedScore.students.map(s => s.score || 0).filter(score => !isNaN(score));
      if (scores.length > 0) {
        const sum = scores.reduce((a, b) => a + b, 0);
        averageScore = sum / scores.length;
        maxScore = Math.max(...scores);
        minScore = Math.min(...scores);
      }
    }
    
    return {
      category: category.name,
      groupName: saved.groupName,
      tableNum: tableNum,
      students: saved.students,
      scoreStudents: savedScore ? savedScore.students : [],
      stats: {
        done: doneCount,
        total: totalCount,
        rate: completionRate,
        averageScore: averageScore.toFixed(1),
        maxScore: maxScore,
        minScore: minScore,
        fullScore: this.data.fullScore
      }
    };
  },

  // Excel导出
  exportToExcel(data, filename) {
    wx.showModal({
      title: '导出提示',
      content: '小程序内无法直接生成Excel文件。建议：\n1. 使用云函数导出\n2. 复制数据到其他应用\n3. 联系开发者开启云导出功能',
      showCancel: false,
      confirmText: '知道了'
    });
  },

  // 模态框相关
  closeModals() {
    this.setData({
      showFirstPrefixModal: false,
      showNameModal: false,
      showGroupModal: false,
      showEditStudentModal: false,
      showPrefixModal: false,
      showFullScoreModal: false,
      showSetScoreModal: false,
      showConfirmModal: false,
      showEditDropdown: false
    });
  },

  // 确认框相关
  showConfirm(message, callback) {
    this.setData({
      confirmMessage: message,
      confirmCallback: callback,
      showConfirmModal: true,
      showEditDropdown: false
    });
  },

  confirmAction() {
    if (this.data.confirmCallback) {
      this.data.confirmCallback();
    }
    this.closeModals();
  },

  cancelConfirm() {
    this.closeModals();
  }
});