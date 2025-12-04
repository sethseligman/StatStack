# Simple Git Guide for Statstack

## 🎯 The 3 Commands You'll Use 90% of the Time

### 1. **Save Your Work** (Commit)
```bash
git add .
git commit -m "What you changed"
```

### 2. **Upload to GitHub** (Push)
```bash
git push
```

### 3. **Download Latest** (Pull)
```bash
git pull
```

---

## 📋 Complete Workflow

### Daily Workflow:
```bash
# 1. Start working (make changes)
# 2. When done with a feature/fix:
git add .
git commit -m "Added NBA challenge feature"
git push
```

### If You Need to See What Changed:
```bash
git status          # See what files changed
git log             # See commit history
```

### If Something Broke (Go Back):
```bash
git log                    # Find the commit hash (first 7 characters)
git checkout <hash>        # Go back to that version
git checkout main          # Come back to latest
```

---

## 🚨 Important Notes

- **Always commit before big changes** - It's like saving your game
- **Write clear commit messages** - "Fixed bug" is better than "stuff"
- **Push regularly** - Don't wait weeks, push daily if possible
- **Pull before starting work** - Get latest changes first

---

## 🔄 Common Scenarios

### "I want to save my work"
```bash
git add .
git commit -m "Description of changes"
git push
```

### "I want to see what I changed"
```bash
git status
```

### "I want to undo my last commit (but keep the changes)"
```bash
git reset --soft HEAD~1
```

### "I want to completely undo my last commit"
```bash
git reset --hard HEAD~1
```

---

## 💡 Pro Tips

1. **Commit often** - Small commits are easier to understand
2. **Write good messages** - Future you will thank you
3. **Don't commit node_modules** - It's already in .gitignore
4. **Use branches for experiments** - But for now, main branch is fine

---

## 🆘 If You Get Confused

Just remember: **Add → Commit → Push**

That's it! Everything else is optional.

