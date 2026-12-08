import * as THREE from 'three';
import { createNavigation } from './navigation.js';

//
// Scene
//
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);

//
// Camera
//
const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth/window.innerHeight,
    0.1,
    1000
);

camera.position.set(40,30,60);
camera.lookAt(0,0,0);

//
// Renderer
//
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setSize(window.innerWidth,window.innerHeight);
renderer.shadowMap.enabled = true;

document.body.appendChild(renderer.domElement);


//
// Navigation
//
const controls =
    createNavigation(
        camera,
        renderer
    );

//
// Lights
//
const ambient = new THREE.AmbientLight(0xffffff,1.4);
scene.add(ambient);

const sun = new THREE.DirectionalLight(0xffffff,2);
sun.position.set(50,100,50);
scene.add(sun);

//
// Ground
//
const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(200,200),
    new THREE.MeshStandardMaterial({
        color:0x3b7d3b
    })
);

grass.rotation.x = -Math.PI/2;
scene.add(grass);

//
// Road
//
const road = new THREE.Mesh(
    new THREE.PlaneGeometry(30,180),
    new THREE.MeshStandardMaterial({
        color:0x222222
    })
);

road.rotation.x=-Math.PI/2;
road.position.y=0.01;

scene.add(road);

//
// Footpaths
//
function createFootpath(x){

    const fp = new THREE.Mesh(
        new THREE.PlaneGeometry(8,180),
        new THREE.MeshStandardMaterial({
            color:0xcccccc
        })
    );

    fp.rotation.x=-Math.PI/2;
    fp.position.set(x,0.02,0);

    scene.add(fp);
}

createFootpath(-19);
createFootpath(19);

//
// Lane markings
//
for(let z=-85;z<90;z+=10){

    const mark = new THREE.Mesh(
        new THREE.BoxGeometry(0.5,0.05,5),
        new THREE.MeshStandardMaterial({
            color:0xffffff
        })
    );

    mark.position.set(0,0.05,z);

    scene.add(mark);
}

//
// Buildings
//
function createBuilding(){

    const h = 10 + Math.random()*25;

    const b = new THREE.Mesh(
        new THREE.BoxGeometry(12,h,12),
        new THREE.MeshStandardMaterial({
            color:new THREE.Color(
                0.5+Math.random()*0.3,
                0.5+Math.random()*0.3,
                0.5+Math.random()*0.3
            )
        })
    );

    b.position.y = h/2;

    return b;
}

for(let z=-80;z<=80;z+=20){

    const left = createBuilding();
    left.position.x = -35;
    left.position.z = z;
    scene.add(left);

    const right = createBuilding();
    right.position.x = 35;
    right.position.z = z;
    scene.add(right);
}

//
// Trees
//
function createTree(){

    const tree = new THREE.Group();

    const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4,0.6,3),
        new THREE.MeshStandardMaterial({
            color:0x8b4513
        })
    );

    trunk.position.y=1.5;

    const leaves = new THREE.Mesh(
        new THREE.SphereGeometry(2,16,16),
        new THREE.MeshStandardMaterial({
            color:0x228822
        })
    );

    leaves.position.y=4;

    tree.add(trunk);
    tree.add(leaves);

    return tree;
}

for(let z=-90;z<=90;z+=12){

    const t1 = createTree();
    t1.position.set(-28,0,z);

    const t2 = createTree();
    t2.position.set(28,0,z);

    scene.add(t1);
    scene.add(t2);
}

//
// Cars
//
const cars=[];

function createCar(color){

    const car = new THREE.Group();

    const body = new THREE.Mesh(
        new THREE.BoxGeometry(3,1.5,6),
        new THREE.MeshStandardMaterial({color})
    );

    body.position.y=1;

    car.add(body);

    return car;
}

for(let i=0;i<30;i++){

    const lane = Math.random()>0.5 ? -7 : 7;

    const car = createCar(
        new THREE.Color().setHSL(
            Math.random(),
            0.8,
            0.5
        )
    );

    car.position.set(
        lane,
        0,
        Math.random()*180-90
    );

    car.userData.speed =
        0.15 + Math.random()*0.25;

    if(lane>0){
        car.rotation.y=Math.PI;
    }

    scene.add(car);
    cars.push(car);
}

//
// People
//
const people=[];

function createPerson(){

    const person = new THREE.Group();

    const body = new THREE.Mesh(
        new THREE.BoxGeometry(
            0.8,2.5,0.8
        ),
        new THREE.MeshStandardMaterial({
            color:0x3366ff
        })
    );

    body.position.y=1.4;

    const head = new THREE.Mesh(
        new THREE.SphereGeometry(
            0.45,
            12,
            12
        ),
        new THREE.MeshStandardMaterial({
            color:0xffcc99
        })
    );

    head.position.y=3.1;

    person.add(body);
    person.add(head);

    return person;
}

for(let i=0;i<50;i++){

    const p = createPerson();

    p.position.set(
        Math.random()>0.5 ? -19 : 19,
        0,
        Math.random()*180-90
    );

    p.userData.speed =
        0.02 + Math.random()*0.05;

    p.userData.offset =
        Math.random()*100;

    scene.add(p);

    people.push(p);
}

//
// Animation
//
function animate(){

    requestAnimationFrame(animate);

    //
    // Cars
    //
    cars.forEach(car=>{

        if(car.position.x < 0){

            car.position.z +=
                car.userData.speed;

            if(car.position.z > 95)
                car.position.z = -95;
        }
        else{

            car.position.z -=
                car.userData.speed;

            if(car.position.z < -95)
                car.position.z = 95;
        }
    });

    //
    // People
    //
    people.forEach(p=>{

        p.position.z +=
            p.userData.speed;

        p.position.y =
            Math.sin(
                Date.now()*0.01 +
                p.userData.offset
            ) * 0.1;

        if(p.position.z > 95)
            p.position.z = -95;
    });
	
	// navigation
	controls.update();

    renderer.render(
        scene,
        camera
    );
}

animate();

//
// Resize
//
window.addEventListener(
    'resize',
    ()=>{

        camera.aspect =
            window.innerWidth /
            window.innerHeight;

        camera.updateProjectionMatrix();

        renderer.setSize(
            window.innerWidth,
            window.innerHeight
        );
    }
);