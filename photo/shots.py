rad=math.radians
def place(r,yaw=-38,x=0,y=0): r.rotation_euler=(0,0,rad(yaw)); r.location=(x,y,0); return r
Z=-.868
if shot in('hero','herot'):
    place(build(FIN))
    cyc('#aaa5b3',z=Z)
    amb('#c9c6d0',.30)
    area((-3.2,-3.0,4.0),(0,0,0),2.2,430,'#fff6ec')
    area((4.2,-.6,1.4),(0,0,0),.9,80,'#e6e0f5',3.6)
    area((.6,3.2,3.4),(0,0,.2),2.6,130)
    area((-1.6,-6,.3),(0,0,0),.30,46,'#ffffff',3.4)
    if shot=='hero':
        cam((0,-7.4,.80),(0,0,.03),66,shift=(-.205,.012))
    else:
        cam((0,-9.4,.95),(0,0,.02),68,shift=(.0,.055))
tallshot=shot in('dayt','nightt')
shot={'dayt':'day','nightt':'night'}.get(shot,shot)
if shot in('day','night'):
    place(build(FIN),-20)
    d=shot=='day'
    cyc('#d9d7dc' if d else '#3a3540',z=Z)
    amb('#e9e8ec' if d else '#4a4450',.75 if d else .16)
    if d:
        area((-3,-3.4,5),(0,0,0),4,520,'#ffffff')
        area((4,-2,3),(0,0,0),3,140)
        area((0,3,4),(0,0,0),3,100)
    else:
        area((-3.4,1.4,2.2),(0,0,.1),.7,330,'#fff3ea',3.2)
        area((3.4,1.0,1.8),(0,0,.1),.7,260,'#e2d8f2',3.2)
        area((0,-1.6,5.2),(0,0,.2),1.4,190,'#fff1e2')
        area((-1.8,-6,.6),(0,0,0),.4,60,'#ffffff',3)
    cam((0,-9.2,.62),(0,0,.04),72) if not tallshot else cam((0,-9.6,.62),(0,0,.04),68,shift=(0,.01))
if shot=='plate':
    place(build(FIN),-90)
    amb('#a59fae',.34)
    o=cyc('#4b4356',z=-3,back=4)
    area((-2.6,-2.6,1.6),(0,-.8,-.36),.9,260,'#fff4e8',2.6)
    area((2.6,-1.6,-.9),(0,-.8,-.36),.5,130,'#e6def5',2.6)
    area((.4,-1.6,2.6),(0,-.8,-.36),.7,150)
    cam((-1.35,-2.75,.30),(.02,-.86,-.36),88,dof=((-.05,-.88,-.42),2.2))
if shot=='pad':
    place(build(FIN),-46)
    amb('#cfccd4',.42)
    cyc('#bdb8c4',z=-3,back=5)
    area((-2.2,-3.2,2.2),(-.5,.5,-.3),1.4,260,'#fff5ea')
    area((2.6,-1.0,.4),(-.5,.5,-.3),.6,70,'#ffffff',2.4)
    p=(-.46,.48,-.34)
    cam((-.35,-3.1,.10),(p[0]+.13,p[1],p[2]),84,dof=((-.40,.36,-.36),2.8))
if shot=='band':
    place(build(FIN),-32)
    amb('#c4bfca',.42)
    cyc('#8b8396',z=-3,back=4)
    area((-2.4,-2.6,3.2),(0,0,.8),1.5,260,'#fff4e8')
    area((2.8,.8,2.2),(0,0,.8),.5,90,'#e9e2fa',2.4)
    cam((1.7,-3.7,1.75),(.20,0,.70),88,dof=((.30,-.15,.72),2.6))
if shot=='lay':
    r=build(FIN)
    r.rotation_euler=(rad(-90),0,rad(24))
    r.location=(0,0,.525)
    m=cyc('#8f86a0',z=0,back=14)
    amb('#c9c4d2',.35)
    area((-4.6,2.6,3.6),(0,0,.3),.9,430,'#fff1e0')
    area((3,-3,5),(0,0,0),3,60)
    cam((.25,-.6,9.6),(.25,.0,.3),92)
if shot=='family':
    for i,f in enumerate(('plata','arena','malva','grafito')):
        place(build(f),-52,(i-1.5)*1.42,(i-1.5)*-.10)
    cyc('#c9c6cd',z=Z)
    amb('#dcdae0',.5)
    area((-4,-4,5),(0,0,0),3.6,640,'#fff8f0')
    area((5,-1,2),(1,0,0),1.2,120,'#ffffff',3.4)
    area((0,3.4,4),(0,0,0),4,150)
    cam((0,-14.5,1.1),(0,0,.0),74)
if shot=='close':
    place(build(FIN),-90)
    amb('#332e3a',.30)
    cyc('#2b2632',z=-6,back=7,rough=.9)
    area((-1.9,1.7,-1.1),(0,-.5,-.36),.6,420,'#fff3ea',3.0)
    area((-2.2,-1.5,-1.4),(0,-.8,-.4),.5,60,'#ffffff',2.6)
    area((1.2,1.6,2.6),(0,-.3,.3),1.0,240,'#e6dcf6')
    cam((0,-7.5,-.30),(0,-.6,-.02),70,shift=(-.18,0))
