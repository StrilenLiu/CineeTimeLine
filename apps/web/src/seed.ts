import { createProject, createTask, createGroup, addDaysISO, todayISO, TASK_COLORS } from '@cinee/core';
import type { Project, Task } from '@cinee/core';

export function seedProject(): Project {
  const t = todayISO();
  const p = createProject('示例拍摄计划');
  const prep = createGroup('筹备');
  const shoot = createGroup('拍摄');
  const post = createGroup('后期');
  p.groups = [prep, shoot, post];

  const mk = (groupId: string, name: string, from: number, to: number, color: string, radius: number, extra?: Partial<Task>) => {
    const task = createTask(groupId, addDaysISO(t, from), to - from + 1);
    task.name = name;
    task.color = color;
    task.radius = radius;
    return Object.assign(task, extra);
  };

  p.tasks = [
    mk(prep.id, '堪景筹备开机', -9, -2, TASK_COLORS[1], 0.3),
    mk(prep.id, '剧本围读', -6, -3, TASK_COLORS[2], 1, { fill: { type: 'aqua', dir: 'lr', color2: '#fff' } }),
    mk(prep.id, '演员试镜', -4, -1, TASK_COLORS[3], 1),
    mk(shoot.id, '关键镜头拍摄', -1, 6, TASK_COLORS[2], 0.3, { fill: { type: 'gradient', dir: 'lr', color2: '#5aa7c7' } }),
    mk(shoot.id, '航拍素材采集', 2, 8, TASK_COLORS[4], 1, { fill: { type: 'liquid', dir: 'lr', color2: '#fff' } }),
    mk(shoot.id, '场景扫描', 4, 5, TASK_COLORS[3], 0, { borderWidth: 2, borderColor: 'auto' }),
    mk(post.id, 'CG 环境制作', 5, 14, TASK_COLORS[1], 0.3, { fill: { type: 'frosted', dir: 'lr', color2: '#fff' } }),
    mk(post.id, '剪辑', 8, 16, TASK_COLORS[2], 1, { fill: { type: 'gradient', dir: 'tb', color2: '#2f6f5e' } }),
    mk(post.id, '调色交付', 15, 20, TASK_COLORS[5], 1, { fill: { type: 'gradient', dir: 'd1', color2: '#1d4a3e' } }),
  ];
  return p;
}