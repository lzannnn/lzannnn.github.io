// 修改这里就能更新主页。中英文内容按 [中文, English] 填写，也可以只填一个字符串。
window.portfolio = {
  profile: {
    bio: [
      '我喜欢从身边的物体出发，研究怎样把照片里的细节还原到三维空间。我也关心机器人如何判断物体的位置，并把感知到的信息转化为动作。',
      'I’m interested in reconstructing everyday objects in 3D from photographs. I also explore how robots locate objects in space and turn what they see into motion.'
    ],
    github: '',
    email: '',
    resume: ''
  },

  topics: {
    gs: {
      name: ['3DGS', '3DGS'],
      title: ['三维高斯泼溅', '3D Gaussian Splatting'],
      icon: 'cube',
      question: ['怎样从多个角度的照片中重建一个物体，并从没拍过的角度观察它？', 'How can we reconstruct an object from several photographs and see it from a new angle?']
    },
    embodied: {
      name: ['具身智能', 'Embodied AI'],
      icon: 'robot',
      question: ['当目标在移动时，机械臂应该怎样调整关节，才能让末端跟上它？', 'How should a robot adjust its joints to follow a moving target?']
    },
    spatial: {
      name: ['空间感知', '3D perception'],
      title: ['三维空间感知', '3D perception'],
      icon: 'scan',
      question: ['从不同视角观察一组离散的点，哪些线索能帮助我们判断物体的远近和形状？', 'Which cues help us judge distance and shape when looking at a point cloud from different angles?']
    }
  },

  // 每个项目用唯一的 id。首页只显示摘要，详情页按 media 中的顺序展示实拍、渲染结果或视频。
  projects: [
    {
      id: 'figurine',
      topic: 'gs',
      status: ['进行中', 'In progress'],
      title: ['用 3DGS 重建我的手办', 'Reconstructing my figurine with 3DGS'],
      summary: [
        '从多视角照片出发，尝试把自己的手办还原成可从不同角度观察的三维模型。',
        'Using photos from multiple viewpoints to reconstruct a figurine from my collection and see it from new angles.'
      ],
      sections: [
        {
          heading: ['项目目标', 'Goal'],
          text: [
            '我想把手办从桌面搬到屏幕上。计划用不同角度的照片训练 3D 高斯泼溅模型，再用新的视角检查重建效果。',
            'I want to bring a physical figurine from my desk to the screen. The plan is to train a 3D Gaussian splatting model on photographs from several angles, then inspect it from new viewpoints.'
          ]
        },
        {
          heading: ['想验证的问题', 'Questions to test'],
          text: [
            '转到相邻视角时，细小的轮廓能否保持连贯？反光和相互遮挡的部分，在哪些角度最容易丢失细节？',
            'Will small contours stay consistent across nearby viewpoints? Where will reflections and occlusions cause the most detail to be lost?'
          ]
        }
      ],
      media: [
        // { src: './assets/figurine/photo.webp', caption: ['实拍', 'Input photograph'] },
        // { src: './assets/figurine/orbit.mp4', video: true, caption: ['环绕渲染', 'Orbit render'] }
      ],
      code: '',
      link: ''
    }
  ],

  // 下列两项为网页内置的原理演示，单独标识，不计入个人研究成果。可将 demos 设为 [] 隐藏。
  demos: [
    {
      id: 'arm', topic: 'embodied',
      title: ['机械臂的逆运动学', 'Robot arm inverse kinematics'],
      summary: ['拖动目标点，观察两段机械臂如何调整关节角度。', 'Move the target and see how a two-link arm adjusts its joint angles.']
    },
    {
      id: 'cloud', topic: 'spatial',
      title: ['从点云看三维空间', 'A room in point clouds'],
      summary: ['旋转房间，调整采样密度，用颜色观察空间中的远近关系。', 'Orbit a room, adjust the density of the points and explore depth through color.']
    }
  ]
};
