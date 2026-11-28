import {test, expect} from '@playwright/test';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const lessonId = '111111111111111111111111', quizId = '222222222222222222222222', cid = '444444444444444444444444';
const user = {id: '333333333333333333333333', name: 'Browser Tester', email: 'browser@example.com', native_language: 'English', target_language: 'Spanish'};
const lesson = {id: lessonId, title: 'First Spanish words', language: 'Spanish', language_code: 'es', level: 'beginner', content: 'Learn a greeting.', vocabulary: ['Hola'], examples: [{text: 'Hola, Ana.', translation: 'Hello, Ana.'}], exercises: []};
const token = `header.${Buffer.from(JSON.stringify({sub: user.id, exp: Date.now()/1000 + 3600})).toString('base64url')}.synthetic`;
test.beforeEach(async ({page}) => {
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname, method = route.request().method();
    let data;
    if (path === '/api/auth/register' || path === '/api/auth/me') data = user;
    else if (path === '/api/auth/login') data = {access_token: token};
    else if (path === '/api/languages') data = {languages: ['English','Spanish','Hindi'].map((name,i)=>({name,native_name:name,code:['en','es','hi'][i]})),levels:['beginner','intermediate','advanced']};
    else if (path === '/api/lessons') data = [lesson];
    else if (path === `/api/lessons/${lessonId}`) data = lesson;
    else if (path.endsWith('/complete')) data = {message:'Lesson marked complete'};
    else if (path === '/api/progress/me') data = {lessons_completed:1,quizzes_taken:1,average_score:100,percentage_quizzes_taken:1,legacy_quizzes_taken:0,completed_lesson_ids:[lessonId],scoped_lessons_total:1,scoped_lessons_completed:1,level_progress:[{level:'beginner',total_lessons:1,completed_lessons:1}]};
    else if (path === `/api/quizzes/${lessonId}`) data = {id:quizId,lesson_id:lessonId,questions:[{question:'Choose hello',options:['Hola','Gracias']}]};
    else if (path === '/api/quizzes/submit') {expect(route.request().postDataJSON().answers).toEqual([0]);data={score:1,total:1,percentage:100,passed:true,review:[{question:'Choose hello',selected_answer:'Hola',correct_answer:'Hola',is_correct:true,explanation:'Hola is a greeting.'}]};}
    else if (path === '/api/ai/recommendations') data = {target_language:'Spanish',recommendations:[{lesson_id:lessonId,title:lesson.title,reason:'Continue your learning.'}]};
    else if (path === '/api/ai/capabilities') data = {configured:true,message:'Synthetic browser test provider.',requests_per_minute:10,requests_per_day:100};
    else if (path === '/api/ai/conversations') data = {items:[{id:cid,title:'Saved practice',target_language:'Spanish',level:'beginner',turn_count:1}],next_cursor:null};
    else if (path === `/api/ai/conversations/${cid}`) data = method==='DELETE' ? {message:'Conversation deleted'} : {id:cid,title:'Saved practice',target_language:'Spanish',level:'beginner',turn_count:1,turns:[{message:'Earlier greeting',reply:'Saved tutor reply'}]};
    else if (path === '/api/ai/chat') data = {reply:'Synthetic tutor reply',conversation_id:cid,history_saved:true};
    else if (path === '/api/ai/translate') data = {translation:'Hola, mundo.'};
    else if (path === '/api/ai/grammar') data = {corrected_text:'I am learning.',explanation:'Use am with I.'};
    else {await route.fulfill({status:404,json:{detail:'Unmocked fixture route'}});return;}
    await route.fulfill({json:data});
  });
});
async function authenticate(page) {await page.addInitScript(value=>localStorage.setItem('token',value),token);}

test('production registration/login and lesson/quiz workflow', async ({page}) => {
  await page.goto('/register');
  await page.getByLabel('Your name').fill(user.name);
  await page.getByLabel('Email address').fill(user.email);
  await page.getByLabel('Create a password',{exact:true}).fill('synthetic-password-only');
  await page.getByLabel('Native language',{exact:false}).selectOption('English');
  await page.getByLabel('I want to learn').selectOption('Spanish');
  await page.locator('button[type=submit]').click();
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel('Email address').fill(user.email);
  await page.getByLabel('Password',{exact:true}).fill('synthetic-password-only');
  await page.getByRole('button',{name:'Continue learning',exact:true}).click();
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.locator('.stat-value')).toHaveText(['1','1','100%']);
  await page.goto(`/lessons/${lessonId}`);
  await page.getByRole('button',{name:'Complete lesson & take quiz'}).click();
  await page.getByRole('radio',{name:/Hola/}).check();
  await page.getByRole('button',{name:'Submit my answers'}).click();
  await expect(page.locator('.result-score')).toHaveText('100%');
  await expect(page.locator('.answer-review')).toContainText('Hola is a greeting.');
});

test('compiled AI writing tools and saved history restore', async ({page}) => {
  await authenticate(page);
  await page.goto('/translate');
  await page.getByLabel('Text to translate').fill('Hello');
  await page.getByRole('button',{name:'Translate text',exact:true}).click();
  await expect(page.locator('.ai-result-text')).toHaveText('Hola, mundo.');
  await page.goto('/grammar');
  await page.getByLabel('Text to correct').fill('I is learning.');
  await page.getByRole('button',{name:'Check grammar',exact:true}).click();
  await expect(page.locator('.ai-result-text')).toHaveText('I am learning.');
  await page.goto('/chat');
  await expect(page.getByRole('log')).toContainText('Saved tutor reply');
  await page.reload();
  await expect(page.getByRole('log')).toContainText('Earlier greeting');
  await page.getByLabel('Message your AI tutor').fill('Practice please');
  await page.getByRole('button',{name:'Send message',exact:true}).click();
  await expect(page.getByRole('log')).toContainText('Synthetic tutor reply');
});

for (const width of [375,768,1440]) test(`responsive course layout at ${width}px`, async ({page}) => {
  await page.setViewportSize({width,height:900});
  await authenticate(page); await page.goto('/lessons');
  await expect(page.locator('.course-card')).toHaveCount(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
  if (width <= 760) {await page.getByRole('button',{name:'Open navigation',exact:true}).click();await expect(page.getByRole('button',{name:'Close navigation',exact:true})).toBeVisible();}
});

test('unauthenticated compiled routes redirect to accessible login', async ({page}) => {
  await page.goto('/chat');await expect(page).toHaveURL(/\/login/);
  await expect(page.getByLabel('Email address')).toBeVisible();
  await expect(page.getByRole('button',{name:'Continue learning',exact:true})).toBeVisible();
});

for (const path of ['/','/login','/register','/dashboard','/lessons',`/lessons/${lessonId}`,`/quiz/${lessonId}`,'/chat','/translate','/grammar','/profile']) {
  test(`accessibility checks: ${path}`, async ({page}) => {
    await authenticate(page);await page.goto(path);
    await page.waitForLoadState('networkidle');
    await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
    const results = await page.evaluate(()=>window.axe.run(document, {runOnly:{type:'tag',values:['wcag2a','wcag2aa']}}));
    await test.info().attach('axe-results', {body: JSON.stringify(results.violations, null, 2), contentType: 'application/json'});
    expect(results.violations.map(item=>({id:item.id,targets:item.nodes.map(node=>node.target)}))).toEqual([]);
  });
}
