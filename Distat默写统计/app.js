// app.js
App({
  globalData: {
    TOTAL_STUDENTS: 54,
    TOTAL_TABLES: 40,
    GROUP_CATEGORIES: [
      { prefix: "", name: "自由组", range: [1, 10], hasPrefix: false, type: "free" },
      { prefix: "九班默写", name: "九班默写", range: [11, 20], hasPrefix: true, type: "memorize" },
      { prefix: "", name: "自由组", range: [21, 30], hasPrefix: false, type: "free" },
      { prefix: "十班默写", name: "十班默写", range: [31, 40], hasPrefix: true, type: "memorize" }
    ]
  },
  
  onLaunch() {
    // 小程序启动逻辑
    this.initStorage();
    
    // 加载用户设置的前缀
    const savedPrefixes = wx.getStorageSync('classPrefixes');
    if (savedPrefixes) {
      const newCategories = [
        { prefix: "", name: "自由组", range: [1, 10], hasPrefix: false, type: "free" },
        { prefix: savedPrefixes.nine || "九班默写", name: savedPrefixes.nine || "九班默写", range: [11, 20], hasPrefix: true, type: "memorize" },
        { prefix: "", name: "自由组", range: [21, 30], hasPrefix: false, type: "free" },
        { prefix: savedPrefixes.ten || "十班默写", name: savedPrefixes.ten || "十班默写", range: [31, 40], hasPrefix: true, type: "memorize" }
      ];
      
      this.globalData.GROUP_CATEGORIES = newCategories;
    }
  },
  
  initStorage() {
    // 初始化存储
    const TOTAL_TABLES = this.globalData.TOTAL_TABLES;
    
    for (let i = 1; i <= TOTAL_TABLES; i++) {
      // 默写数据
      const key = `table_${i}`;
      const saved = wx.getStorageSync(key);
      
      if (!saved) {
        const students = [];
        for (let j = 0; j < this.globalData.TOTAL_STUDENTS; j++) {
          students.push({ 
            id: `stu_${j}`, 
            name: `学生${j+1}`, 
            status: "未过" 
          });
        }
        
        const category = this.getCategoryInfo(i);
        const groupName = this.getFullGroupName(i);
        
        wx.setStorageSync(key, {
          groupName: groupName,
          students: students,
          updatedAt: new Date().toISOString(),
          tableNum: i
        });
      }
      
      // 分数数据
      const scoreKey = `score_table_${i}`;
      const savedScore = wx.getStorageSync(scoreKey);
      
      if (!savedScore) {
        const saved = wx.getStorageSync(key) || { students: [] };
        const scoreStudents = saved.students.map((student, index) => ({
          id: student.id,
          name: student.name,
          score: 0
        }));
        
        wx.setStorageSync(scoreKey, {
          students: scoreStudents,
          updatedAt: new Date().toISOString(),
          tableNum: i
        });
      }
    }
  },
  
  getCategoryInfo(tableNum) {
    tableNum = parseInt(tableNum);
    const categories = this.globalData.GROUP_CATEGORIES;
    for (let category of categories) {
      if (tableNum >= category.range[0] && tableNum <= category.range[1]) {
        return category;
      }
    }
    return { prefix: "", name: "未分类", hasPrefix: false, type: "free" };
  },
  
  getFullGroupName(tableNum, customName = "") {
    const category = this.getCategoryInfo(tableNum);
    
    if (customName) {
      if (category.hasPrefix && !customName.startsWith(category.prefix)) {
        return `${category.prefix} - ${customName}`;
      } else {
        return customName;
      }
    }
    
    if (category.hasPrefix) {
      return `${category.prefix} - 第${tableNum}组`;
    } else {
      return `自由组 - 第${tableNum}组`;
    }
  }
});